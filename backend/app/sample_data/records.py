"""Turns the made-up companies, people and deals into records, with dates counted from today."""

import re
from collections.abc import Iterable, Iterator
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import Connection, Table, insert

from app import clock
from app.database import Record
from app.months import first_of_month
from app.sample_data.companies import COMPANIES, PEOPLE
from app.sample_data.sales import DEALS
from app.sample_data.shapes import Closed, Company, Log, Person, SampleDeal
from app.stages import OPEN_STAGES, USUAL_PROBABILITY, Stage
from app.tables import (
    EventKind,
    Status,
    activities,
    contacts,
    deals,
    events,
    organizations,
)

FIRST_HOUR, WORKING_HOURS = 9, 8
LONGEST_MONTH = 31
DAYS_EARLY = 7  # Closed deals were expected to close a week later than they did.

# Someone becomes these when one of their deals first reaches the stage.
STATUS_AT = {Stage.QUALIFIED: Status.QUALIFIED, Stage.WON: Status.CUSTOMER}

Move = tuple[Stage, datetime]


@dataclass(frozen=True)
class Calendar:
    today: date
    now: datetime

    def moment(self, day: date, turn: int) -> datetime:
        """A time in that day's working hours, or now if that's still to come."""
        varied = day.toordinal() + turn
        local = time(FIRST_HOUR + varied % WORKING_HOURS, varied * 17 % 60)
        return min(datetime.combine(day, local).astimezone(UTC), self.now)

    def closing_day(self, closed: Closed) -> date:
        """This month's days are squeezed into the part of it that has passed."""
        days_in = closed.day - 1
        if closed.months_back == 0:
            days_in = days_in * (self.today.day - 1) // (LONGEST_MONTH - 1)
        return first_of_month(self.today, closed.months_back) + timedelta(days=days_in)


@dataclass(frozen=True)
class DealStory:
    """A deal with its real dates."""

    deal: SampleDeal
    close_date: date
    moves: tuple[Move, ...]  # Each stage it has been in, and when it got there
    log: tuple[Record, ...]


def add_sample_records(connection: Connection) -> None:
    calendar = Calendar(clock.today(), clock.now())
    stories = [_deal_story(deal, calendar, turn) for turn, deal in enumerate(DEALS)]
    logs = {
        person.name: _log_rows(person.log, calendar.today, calendar, turn)
        for turn, person in enumerate(PEOPLE)
    }
    theirs = {
        person.name: [story for story in stories if story.deal.contact == person.name]
        for person in PEOPLE
    }
    met = {name: _first_moment(theirs[name], logs[name]) for name in theirs}

    company_ids = {
        company.name: _add(connection, organizations, _company_row(company, met))
        for company in COMPANIES
    }
    contact_ids = {}
    for number, person in enumerate(PEOPLE):
        changes = _status_changes(theirs[person.name])
        row = _person_row(person, number, met[person.name], changes)
        row["organization_id"] = company_ids.get(person.company)
        contact_id = contact_ids[person.name] = _add(connection, contacts, row)
        _add_all(connection, activities, logs[person.name], contact_id=contact_id)

    companies = {person.name: person.company for person in PEOPLE}
    for story, position in _in_columns(stories):
        links = {
            "contact_id": contact_ids[story.deal.contact],
            "organization_id": company_ids.get(companies[story.deal.contact]),
        }
        deal_id = _add(connection, deals, _deal_row(story) | links | {"position": position})
        _add_all(connection, activities, story.log, deal_id=deal_id)
        _add_all(connection, events, _event_rows(None, story.moves), deal_id=deal_id)

    # After the deals' own, as the app does it: a deal is won, and then it has a new customer.
    for name, contact_id in contact_ids.items():
        changes = _event_rows(Status.LEAD, _status_changes(theirs[name]))
        _add_all(connection, events, changes, contact_id=contact_id)


def _deal_story(deal: SampleDeal, calendar: Calendar, turn: int) -> DealStory:
    stages = [*OPEN_STAGES[: len(deal.reached)]]
    days_before = [*deal.reached]
    if isinstance(deal.closes, Closed):
        close_date = last_day = calendar.closing_day(deal.closes)
        stages.append(deal.stage)
        days_before.append(0)
    else:
        close_date, last_day = calendar.today + timedelta(days=deal.closes), calendar.today
    moves = tuple(
        (stage, calendar.moment(last_day - timedelta(days=days), turn))
        for stage, days in zip(stages, days_before, strict=True)
    )
    return DealStory(deal, close_date, moves, _log_rows(deal.log, last_day, calendar, turn))


def _log_rows(
    log: Iterable[Log], last_day: date, calendar: Calendar, turn: int
) -> tuple[Record, ...]:
    return tuple(_log_row(entry, last_day, calendar, turn) for entry in log)


def _log_row(entry: Log, last_day: date, calendar: Calendar, turn: int) -> Record:
    day = last_day - timedelta(days=entry.days)
    follow_up_date = done_at = None
    if entry.due is not None:
        follow_up_date = calendar.today + timedelta(days=entry.due)
    if entry.done_after is not None:
        follow_up_date = day + timedelta(days=entry.done_after)
        done_at = calendar.moment(follow_up_date, turn)
    occurred_at = calendar.moment(day, turn + 1)  # Not at the very moment of a move that day
    return {
        "type": entry.type,
        "description": entry.text,
        "occurred_at": occurred_at,
        "follow_up_date": follow_up_date,
        "done_at": done_at,
        "created_at": occurred_at,
        "updated_at": done_at or occurred_at,
    }


def _first_moment(stories: Iterable[DealStory], log: Iterable[Record]) -> datetime:
    """When someone was first met: they have to be there before anything happens with them."""
    moments = [at for story in stories for _, at in story.moves]
    return min([*moments, *(entry["occurred_at"] for entry in log)])


def _status_changes(stories: Iterable[DealStory]) -> list[tuple[Status, datetime]]:
    moves = [move for story in stories for move in story.moves]
    reached = {
        status: [at for stage, at in moves if stage == stage_needed]
        for stage_needed, status in STATUS_AT.items()
    }
    return [(status, min(moments)) for status, moments in reached.items() if moments]


def _company_row(company: Company, met: dict[str, datetime]) -> Record:
    added_at = min(met[person.name] for person in PEOPLE if person.company == company.name)
    return {
        "name": company.name,
        "website": f"https://{_domain(company.name)}",
        "industry": company.industry,
        "notes": company.notes,
        "created_at": added_at,
        "updated_at": added_at,
    }


def _person_row(
    person: Person, number: int, added_at: datetime, changes: list[tuple[Status, datetime]]
) -> Record:
    phones = {company.name: company.phone for company in COMPANIES}
    phone = f"{phones.get(person.company, '(202) 555-01')}{number:02}"
    mailbox = person.name.lower().replace(" ", ".")
    status, changed_at = changes[-1] if changes else (Status.LEAD, added_at)
    return {
        "name": person.name,
        "email": f"{mailbox}@{_domain(person.company)}",
        "phone": phone if person.has_phone else None,
        "job_title": person.job_title,
        "status": status,
        "created_at": added_at,
        "updated_at": changed_at,
    }


def _domain(company: str | None) -> str:
    """An address under example.com, which is kept for examples and never belongs to anyone."""
    if company is None:
        return "example.com"
    return f"{re.sub('[^a-z]', '', company.lower())}.example.com"


def _deal_row(story: DealStory) -> Record:
    deal, is_closed = story.deal, isinstance(story.deal.closes, Closed)
    usual = USUAL_PROBABILITY[deal.stage]
    return {
        "name": deal.name,
        "stage": deal.stage,
        "value": deal.value,
        "probability": usual if deal.probability is None else deal.probability,
        "close_date": story.close_date,
        "expected_close_date": (
            story.close_date + timedelta(days=DAYS_EARLY) if is_closed else None
        ),
        "created_at": story.moves[0][1],
        "updated_at": story.moves[-1][1],
    }


def _event_rows(
    start: Status | None, changes: Iterable[tuple[Stage | Status, datetime]]
) -> Iterator[Record]:
    """What the app would have recorded, had it been there. A deal has no start: it's added."""
    before = start
    for after, at in changes:
        if before is None:
            kind = EventKind.DEAL_ADDED
        elif isinstance(after, Status):
            kind = EventKind.STATUS_CHANGED
        else:
            kind = EventKind.STAGE_CHANGED
        yield {"kind": kind, "from_value": before, "to_value": after, "occurred_at": at}
        before = after


def _in_columns(stories: Iterable[DealStory]) -> Iterator[tuple[DealStory, int]]:
    """Each deal with its place in its column: the last to arrive is at the top."""
    newest_first = sorted(stories, key=lambda story: story.moves[-1][1], reverse=True)
    for stage in Stage:
        column = [story for story in newest_first if story.deal.stage == stage]
        yield from ((story, place) for place, story in enumerate(column))


def _add(connection: Connection, table: Table, row: Record) -> int:
    return connection.execute(insert(table).values(row)).inserted_primary_key[0]


def _add_all(connection: Connection, table: Table, rows: Iterable[Record], **owner: int) -> None:
    owned = [row | owner for row in rows]
    if owned:
        connection.execute(insert(table), owned)
