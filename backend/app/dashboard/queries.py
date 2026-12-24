from datetime import date

from sqlalchemy import Connection, Row, case, func, select

from app.stages import OPEN_STAGES, Stage
from app.tables import deals, events


def open_deals(connection: Connection) -> list[Row[tuple[int, int, date]]]:
    """The value, probability and close date of each."""
    query = select(deals.c.value, deals.c.probability, deals.c.close_date)
    return list(connection.execute(query.where(deals.c.stage.in_(OPEN_STAGES))))


def won_deals(connection: Connection, since: date) -> list[Row[tuple[int, date]]]:
    """The value and close date of each deal won on or after a date."""
    is_won = (deals.c.stage == Stage.WON) & (deals.c.close_date >= since)
    return list(connection.execute(select(deals.c.value, deals.c.close_date).where(is_won)))


def furthest_stages(connection: Connection) -> list[Row[tuple[int, Stage, int | None]]]:
    """Each deal's value, its stage now, and the place in OPEN_STAGES of the furthest it reached.

    A deal that was never in an open stage has no place.
    """
    places = {stage.value: place for place, stage in enumerate(OPEN_STAGES)}
    furthest = func.max(case(places, value=events.c.to_value))
    query = select(deals.c.value, deals.c.stage, furthest).outerjoin_from(deals, events)
    return list(connection.execute(query.group_by(deals.c.id)))
