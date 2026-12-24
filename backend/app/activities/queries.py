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


def _with_names(table: Table) -> Select:
    return (
        select(table, contacts.c.name.label("contact_name"), deals.c.name.label("deal_name"))
        .outerjoin_from(table, contacts, table.c.contact_id == contacts.c.id)
        .outerjoin(deals, table.c.deal_id == deals.c.id)
    )


def _read(connection: Connection, query: Select) -> list[Record]:
    return [dict(row) for row in connection.execute(query).mappings()]
