from datetime import date, datetime
from enum import StrEnum

from sqlalchemy import Connection

from app import clock
from app.activities import queries
from app.contacts.rules import get_contact
from app.database import Record, add_record, delete_record, record_exists, update_record
from app.deals.rules import get_deal
from app.responses import Invalid, NotFound, missing
from app.tables import activities, contacts, deals, events

ACTIVITY = "activity"  # An entry someone logged. The app's own have an EventKind.


class FollowUp(StrEnum):
    OVERDUE = "Overdue"
    TODAY = "Today"
    UPCOMING = "Upcoming"


def add_activity(connection: Connection, new: Record) -> Record:
    _check_owner(connection, new)
    occurred_at = new.get("occurred_at", clock.now())
    _check_not_in_future(occurred_at)
    details = {field: value for field, value in new.items() if field != "done"}
    done_at = _done_at(new["done"], new["follow_up_date"], None)
    row = details | {"occurred_at": occurred_at, "done_at": done_at}
    return get_activity(connection, add_record(connection, activities, row))


def get_activity(connection: Connection, activity_id: int) -> Record:
    return _activity_entry(_find(connection, activity_id))


def edit_activity(connection: Connection, activity_id: int, changes: Record) -> Record:
    activity = _find(connection, activity_id)
    if "occurred_at" in changes:
        _check_not_in_future(changes["occurred_at"])
    details = {field: value for field, value in changes.items() if field != "done"}
    follow_up_date = changes.get("follow_up_date", activity["follow_up_date"])
    # Taking the follow-up date away leaves nothing to be done.
    was_done = activity["done_at"] is not None and follow_up_date is not None
    done_at = _done_at(changes.get("done", was_done), follow_up_date, activity["done_at"])
    update_record(connection, activities, activity_id, details | {"done_at": done_at})
    return get_activity(connection, activity_id)


def delete_activity(connection: Connection, activity_id: int) -> None:
    _find(connection, activity_id)
    delete_record(connection, activities, activity_id)


def deal_timeline(connection: Connection, deal_id: int) -> list[Record]:
    get_deal(connection, deal_id)
    return _timeline(
        queries.deal_entries(connection, activities, deal_id),
        queries.deal_entries(connection, events, deal_id),
    )


def contact_timeline(connection: Connection, contact_id: int) -> list[Record]:
    get_contact(connection, contact_id)
    return _timeline(
        queries.contact_entries(connection, activities, contact_id),
        queries.contact_entries(connection, events, contact_id),
    )


def recent_activity(connection: Connection, count: int) -> list[Record]:
    """The newest entries across every contact and deal."""
    newest = _timeline(
        queries.latest_entries(connection, activities, count),
        queries.latest_entries(connection, events, count),
    )
    return newest[:count]


def list_follow_ups(connection: Connection) -> list[Record]:
    """Every task that isn't done, oldest date first, each with its deal's stage."""
    return [
        _activity_entry(row) | {"deal_stage": row["deal_stage"]}
        for row in queries.list_follow_ups(connection)
    ]


def follow_up_status(follow_up_date: date | None, done_at: datetime | None) -> FollowUp | None:
    if follow_up_date is None or done_at is not None:
        return None
    today = clock.today()
    if follow_up_date < today:
        return FollowUp.OVERDUE
    return FollowUp.TODAY if follow_up_date == today else FollowUp.UPCOMING


def _find(connection: Connection, activity_id: int) -> Record:
    activity = queries.find_activity(connection, activity_id)
    if activity is None:
        raise NotFound("activity")
    return activity


def _timeline(logged: list[Record], recorded: list[Record]) -> list[Record]:
    """Newest first. At the same moment, whatever was saved last comes first."""

    def moment(row: Record) -> tuple[datetime, datetime, int]:
        # The app records an event as it happens, so an event has no created_at of its own.
        return row["occurred_at"], row.get("created_at", row["occurred_at"]), row["id"]

    entries = [(moment(row), _activity_entry(row)) for row in logged]
    entries += [(moment(row), _event_entry(row)) for row in recorded]
    newest_first = sorted(entries, key=lambda entry: entry[0], reverse=True)
    return [entry for _, entry in newest_first]


def _activity_entry(row: Record) -> Record:
    return {
        **_shared_fields(row),
        "kind": ACTIVITY,
        "type": row["type"],
        "description": row["description"],
        "follow_up_date": row["follow_up_date"],
        "follow_up_status": follow_up_status(row["follow_up_date"], row["done_at"]),
        "done": row["done_at"] is not None,
        "from_value": None,
        "to_value": None,
    }


def _event_entry(row: Record) -> Record:
    return {
        **_shared_fields(row),
        "kind": row["kind"],
        "type": None,
        "description": None,
        "follow_up_date": None,
        "follow_up_status": None,
        "done": False,
        "from_value": row["from_value"],
        "to_value": row["to_value"],
    }


def _shared_fields(row: Record) -> Record:
    shared = ("id", "contact_id", "contact_name", "deal_id", "deal_name", "occurred_at")
    return {field: row[field] for field in shared}


def _done_at(done: bool, follow_up_date: date | None, before: datetime | None) -> datetime | None:
    if not done:
        return None
    if follow_up_date is None:
        raise Invalid({"done": "Add a follow-up date before marking this done."})
    return before or clock.now()


def _check_owner(connection: Connection, new: Record) -> None:
    contact_id, deal_id = new["contact_id"], new["deal_id"]
    if (contact_id is None) == (deal_id is None):
        raise Invalid({"contact_id": "Log an activity on one contact or one deal."})
    if contact_id is not None and not record_exists(connection, contacts, contact_id):
        raise Invalid({"contact_id": missing("contact")})
    if deal_id is not None and not record_exists(connection, deals, deal_id):
        raise Invalid({"deal_id": missing("deal")})


def _check_not_in_future(occurred_at: datetime) -> None:
    if occurred_at > clock.now():
        message = "An activity can't be in the future. Use a follow-up date instead."
        raise Invalid({"occurred_at": message})
