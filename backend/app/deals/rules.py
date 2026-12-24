from datetime import date, timedelta
from typing import NamedTuple

from sqlalchemy import Connection

from app import clock
from app.activities.queries import add_event
from app.contacts import rules as contact_rules
from app.database import Record, add_record, delete_record, record_exists, update_record
from app.deals import queries
from app.responses import Conflict, Invalid, NotFound, missing
from app.stages import CLOSED_STAGES, USUAL_PROBABILITY, Stage
from app.tables import EventKind, Status, contacts, deals, organizations

USUAL_DAYS_TO_CLOSE = 30
CLOSED_DAYS_SHOWN = 90

# These depend on each other, so change_stage() and _check_closed() look after them.
STAGE_FIELDS = ("stage", "probability", "close_date")


class Dates(NamedTuple):
    close: date
    remembered: date | None


def list_deals(connection: Connection) -> list[Record]:
    return queries.list_deals(connection)


def get_deal(connection: Connection, deal_id: int) -> Record:
    deal = queries.find_deal(connection, deal_id)
    if deal is None:
        raise NotFound("deal")
    return deal


def add_deal(connection: Connection, new: Record) -> Record:
    _check_links(connection, new)
    _check_closed(new["stage"], new)
    details = {field: value for field, value in new.items() if field not in STAGE_FIELDS}
    # Every deal is saved as a new one first, and then takes its real stage.
    start = {
        "stage": Stage.NEW,
        "probability": USUAL_PROBABILITY[Stage.NEW],
        "close_date": clock.today() + timedelta(days=USUAL_DAYS_TO_CLOSE),
        "position": 0,
    }
    deal_id = add_record(connection, deals, details | start)
    change_stage(connection, deal_id, new["stage"], new, is_new=True)
    return get_deal(connection, deal_id)


def edit_deal(connection: Connection, deal_id: int, changes: Record) -> Record:
    deal = get_deal(connection, deal_id)
    stage = changes.get("stage", deal["stage"])
    _check_links(connection, changes)
    _check_closed(stage, changes)
    if stage == deal["stage"]:
        update_record(connection, deals, deal_id, changes)
    else:
        details = {field: value for field, value in changes.items() if field not in STAGE_FIELDS}
        update_record(connection, deals, deal_id, details)
        change_stage(connection, deal_id, stage, changes)
    return get_deal(connection, deal_id)


def delete_deal(connection: Connection, deal_id: int) -> None:
    get_deal(connection, deal_id)
    delete_record(connection, deals, deal_id)


def list_pipeline(connection: Connection) -> list[Record]:
    closed_since = clock.today() - timedelta(days=CLOSED_DAYS_SHOWN)
    cards = queries.list_cards(connection, closed_since)
    return [
        {"stage": stage, "deals": [card for card in cards if card["stage"] == stage]}
        for stage in Stage
    ]


def move_deal(
    connection: Connection, deal_id: int, stage: Stage, before_deal_id: int | None
) -> Record:
    """Puts a card above another one in a column, or at its end."""
    deal = get_deal(connection, deal_id)
    column = queries.column_ids(connection, stage)
    if before_deal_id is not None and before_deal_id not in column:
        raise Conflict(
            "The card you dropped this above isn't in that column any more. "
            "Refresh the page and try again."
        )
    if before_deal_id == deal_id:
        return deal
    if stage != deal["stage"]:
        change_stage(connection, deal_id, stage, chosen={})

    others = [other for other in column if other != deal_id]
    place = len(others) if before_deal_id is None else others.index(before_deal_id)
    queries.set_order(connection, [*others[:place], deal_id, *others[place:]])
    return get_deal(connection, deal_id)


def change_stage(
    connection: Connection, deal_id: int, stage: Stage, chosen: Record, *, is_new: bool = False
) -> None:
    """Puts a deal at the top of a stage's column, with everything that goes with the change.

    `chosen` holds the probability and close date the person picked, if they did.
    """
    deal = get_deal(connection, deal_id)
    before = None if is_new else deal["stage"]
    dates = _dates_after(before, stage, deal)
    probability = chosen.get("probability")
    changes = {
        "stage": stage,
        "probability": USUAL_PROBABILITY[stage] if probability is None else probability,
        "close_date": chosen.get("close_date") or dates.close,
        "expected_close_date": dates.remembered,
        "position": queries.top_position(connection, stage),
    }
    update_record(connection, deals, deal_id, changes)
    kind = EventKind.DEAL_ADDED if is_new else EventKind.STAGE_CHANGED
    add_event(connection, kind, before, stage, deal_id=deal_id)
    if stage == Stage.WON and deal["contact_id"]:
        contact_rules.change_status(connection, deal["contact_id"], Status.CUSTOMER)


def _dates_after(before: Stage | None, stage: Stage, deal: Record) -> Dates:
    """The dates a deal gets from a stage change. `before` is None for a deal being added."""
    was_closed = before in CLOSED_STAGES
    if stage in CLOSED_STAGES:
        if before is None:
            return Dates(clock.today(), None)
        return Dates(
            clock.today(), deal["expected_close_date"] if was_closed else deal["close_date"]
        )
    if was_closed:
        usual = clock.today() + timedelta(days=USUAL_DAYS_TO_CLOSE)
        return Dates(deal["expected_close_date"] or usual, None)
    return Dates(deal["close_date"], None)


def _check_links(connection: Connection, fields: Record) -> None:
    links = (
        ("organization_id", organizations, "organization"),
        ("contact_id", contacts, "contact"),
    )
    problems = {
        field: missing(kind)
        for field, table, kind in links
        if fields.get(field) and not record_exists(connection, table, fields[field])
    }
    if problems:
        raise Invalid(problems)


def _check_closed(stage: Stage, chosen: Record) -> None:
    """A won or lost deal has a fixed probability, and it can't have closed in the future."""
    if stage not in CLOSED_STAGES:
        return
    probability, close_date = chosen.get("probability"), chosen.get("close_date")
    problems = {}
    if probability not in (None, USUAL_PROBABILITY[stage]):
        problems["probability"] = f"Probability can't be changed on a {stage.lower()} deal."
    if close_date and close_date > clock.today():
        problems["close_date"] = f"The close date of a {stage.lower()} deal can't be in the future."
    if problems:
        raise Invalid(problems)
