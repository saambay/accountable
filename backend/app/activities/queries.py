from sqlalchemy import Connection, Select, Table, insert, select

from app import clock
from app.database import Record
from app.tables import EventKind, activities, contacts, deals, events


def add_event(
    connection: Connection,
    kind: EventKind,
    from_value: str | None,
    to_value: str,
    *,
    contact_id: int | None = None,
    deal_id: int | None = None,
) -> None:
    """Records something the app did by itself, on one contact or one deal."""
    event = {
        "kind": kind,
        "contact_id": contact_id,
        "deal_id": deal_id,
        "from_value": from_value,
        "to_value": to_value,
        "occurred_at": clock.now(),
    }
    connection.execute(insert(events).values(event))


def find_activity(connection: Connection, activity_id: int) -> Record | None:
    rows = _read(connection, _with_names(activities).where(activities.c.id == activity_id))
    return rows[0] if rows else None


def deal_entries(connection: Connection, table: Table, deal_id: int) -> list[Record]:
    """A deal's activities or events, depending on the table."""
    return _read(connection, _with_names(table).where(table.c.deal_id == deal_id))


def contact_entries(connection: Connection, table: Table, contact_id: int) -> list[Record]:
    """A contact's own, and those of the deals where they're the main contact now."""
    is_theirs = (table.c.contact_id == contact_id) | (deals.c.contact_id == contact_id)
    return _read(connection, _with_names(table).where(is_theirs))


def latest_entries(connection: Connection, table: Table, count: int) -> list[Record]:
    """The newest activities or events of all, in the same order as a timeline."""
    order = [table.c[name] for name in ("occurred_at", "created_at", "id") if name in table.c]
    newest_first = [column.desc() for column in order]
    return _read(connection, _with_names(table).order_by(*newest_first).limit(count))


def list_follow_ups(connection: Connection) -> list[Record]:
    """Every task that isn't done, oldest date first."""
    is_to_do = activities.c.follow_up_date.is_not(None) & activities.c.done_at.is_(None)
    query = _with_names(activities).where(is_to_do)
    return _read(connection, query.order_by(activities.c.follow_up_date, activities.c.id))


def _with_names(table: Table) -> Select:
    return (
        select(
            table,
            contacts.c.name.label("contact_name"),
            deals.c.name.label("deal_name"),
            deals.c.stage.label("deal_stage"),
        )
        .outerjoin_from(table, contacts, table.c.contact_id == contacts.c.id)
        .outerjoin(deals, table.c.deal_id == deals.c.id)
    )


def _read(connection: Connection, query: Select) -> list[Record]:
    return [dict(row) for row in connection.execute(query).mappings()]
