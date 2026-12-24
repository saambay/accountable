from datetime import date

from sqlalchemy import Connection, Select, bindparam, func, select, update

from app import clock
from app.database import Record
from app.stages import OPEN_STAGES, Stage
from app.tables import EventKind, activities, contacts, deals, events, organizations

IN_PLACE = (deals.c.position, deals.c.id)


def list_deals(
    connection: Connection, organization_id: int | None = None, contact_id: int | None = None
) -> list[Record]:
    query = _deals().order_by(func.lower(deals.c.name), deals.c.id)
    if organization_id is not None:
        query = query.where(deals.c.organization_id == organization_id)
    if contact_id is not None:
        query = query.where(deals.c.contact_id == contact_id)
    return [dict(row) for row in connection.execute(query).mappings()]


def find_deal(connection: Connection, deal_id: int) -> Record | None:
    row = connection.execute(_deals().where(deals.c.id == deal_id)).mappings().one_or_none()
    return None if row is None else dict(row)


def list_cards(connection: Connection, closed_since: date) -> list[Record]:
    """The pipeline's deals from the top of each column, without those closed before a date."""
    is_shown = deals.c.stage.in_(OPEN_STAGES) | (deals.c.close_date >= closed_since)
    query = _deals().where(is_shown).order_by(*IN_PLACE)
    return [dict(row) for row in connection.execute(query).mappings()]


def column_ids(connection: Connection, stage: Stage) -> list[int]:
    """Every deal in a column, from the top, including those the pipeline hides."""
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(*IN_PLACE)
    return list(connection.scalars(query))


def set_order(connection: Connection, deal_ids: list[int]) -> None:
    places = [{"deal_id": deal_id, "place": place} for place, deal_id in enumerate(deal_ids)]
    in_place = update(deals).where(deals.c.id == bindparam("deal_id"))
    connection.execute(in_place.values(position=bindparam("place")), places)


def top_position(connection: Connection, stage: Stage) -> int:
    """The place above every card in a column."""
    first = connection.scalar(select(func.min(deals.c.position)).where(deals.c.stage == stage))
    return 0 if first is None else first - 1


def _deals() -> Select:
    is_late = deals.c.stage.in_(OPEN_STAGES) & (deals.c.close_date < clock.today())
    activity_count = select(func.count()).where(activities.c.deal_id == deals.c.id)
    stage_change_count = select(func.count()).where(
        events.c.deal_id == deals.c.id, events.c.kind == EventKind.STAGE_CHANGED
    )
    return (
        select(
            *(column for column in deals.c if column.name != "position"),
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
            is_late.label("is_late"),
            activity_count.scalar_subquery().label("activity_count"),
            stage_change_count.scalar_subquery().label("stage_change_count"),
        )
        .outerjoin_from(deals, organizations, deals.c.organization_id == organizations.c.id)
        .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
    )
