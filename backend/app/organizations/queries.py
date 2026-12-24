from sqlalchemy import Connection, Select, func, select

from app.database import Record
from app.stages import OPEN_STAGES
from app.tables import contacts, deals, organizations


def list_organizations(connection: Connection) -> list[Record]:
    return [dict(row) for row in connection.execute(_organizations()).mappings()]


def find_organization(connection: Connection, organization_id: int) -> Record | None:
    query = _organizations().where(organizations.c.id == organization_id)
    row = connection.execute(query).mappings().one_or_none()
    return None if row is None else dict(row)


def _organizations() -> Select:
    its_deals = deals.c.organization_id == organizations.c.id
    is_open = deals.c.stage.in_(OPEN_STAGES)
    contact_count = select(func.count()).where(contacts.c.organization_id == organizations.c.id)
    open_value = select(func.coalesce(func.sum(deals.c.value), 0)).where(its_deals, is_open)
    return select(
        organizations,
        contact_count.scalar_subquery().label("contact_count"),
        select(func.count()).where(its_deals).scalar_subquery().label("deal_count"),
        select(func.count()).where(its_deals, is_open).scalar_subquery().label("open_deal_count"),
        open_value.scalar_subquery().label("open_value"),
    ).order_by(func.lower(organizations.c.name), organizations.c.id)
