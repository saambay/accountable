from sqlalchemy import Connection, Select, func, select

from app.database import Record
from app.tables import EventKind, activities, contacts, deals, events, organizations


def list_contacts(connection: Connection, organization_id: int | None = None) -> list[Record]:
    query = _contacts()
    if organization_id is not None:
        query = query.where(contacts.c.organization_id == organization_id)
    return [dict(row) for row in connection.execute(query).mappings()]


def find_contact(connection: Connection, contact_id: int) -> Record | None:
    query = _contacts().where(contacts.c.id == contact_id)
    row = connection.execute(query).mappings().one_or_none()
    return None if row is None else dict(row)


def _contacts() -> Select:
    deal_count = select(func.count()).where(deals.c.contact_id == contacts.c.id)
    activity_count = select(func.count()).where(activities.c.contact_id == contacts.c.id)
    status_change_count = select(func.count()).where(
        events.c.contact_id == contacts.c.id, events.c.kind == EventKind.STATUS_CHANGED
    )
    return (
        select(
            contacts,
            organizations.c.name.label("organization_name"),
            deal_count.scalar_subquery().label("deal_count"),
            activity_count.scalar_subquery().label("activity_count"),
            status_change_count.scalar_subquery().label("status_change_count"),
        )
        .outerjoin_from(contacts, organizations)
        .order_by(func.lower(contacts.c.name), contacts.c.id)
    )
