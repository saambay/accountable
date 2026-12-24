from sqlalchemy import Connection

from app import clock
from app.activities.rules import list_follow_ups, recent_activity
from app.dashboard import queries
from app.database import Record
from app.months import first_of_month
from app.stages import OPEN_STAGES, Stage, expected_revenue

MONTHS_SHOWN = 12
RECENT_ENTRIES = 6

# Where a deal stands in the funnel. Lost isn't one of them: it counts as far as it got.
FUNNEL_STAGES = (*OPEN_STAGES, Stage.WON)


def get_dashboard(connection: Connection) -> Record:
    months = _months(connection)
    return {
        "revenue_this_month": months[-1]["revenue"],
        "deals_won_this_month": months[-1]["deals_won"],
        **_open_pipeline(connection),
        "months": months,
        "funnel": _funnel(connection),
        "follow_ups": list_follow_ups(connection),
        "recent_activity": recent_activity(connection, RECENT_ENTRIES),
    }


def _open_pipeline(connection: Connection) -> Record:
    deals = queries.open_deals(connection)
    today = clock.today()
    return {
        "open_value": sum(deal.value for deal in deals),
        "expected_revenue": expected_revenue((deal.value, deal.probability) for deal in deals),
        "open_deals": len(deals),
        "late_deals": sum(deal.close_date < today for deal in deals),
    }


def _months(connection: Connection) -> list[Record]:
    """What was won in each of the last 12 months, oldest first, ending with this one."""
    today = clock.today()
    starts = [first_of_month(today, back) for back in reversed(range(MONTHS_SHOWN))]
    won = queries.won_deals(connection, since=starts[0])
    values = {
        start: [deal.value for deal in won if first_of_month(deal.close_date) == start]
        for start in starts
    }
    return [
        {"month": f"{start:%Y-%m}", "revenue": sum(values[start]), "deals_won": len(values[start])}
        for start in starts
    ]


def _funnel(connection: Connection) -> list[Record]:
    """The value that reached each stage, and the share of it that came on from the one before."""
    deals = [
        (value, _place(stage, furthest))
        for value, stage, furthest in queries.furthest_stages(connection)
    ]
    reached = [
        sum(value for value, furthest in deals if furthest >= place)
        for place in range(len(FUNNEL_STAGES))
    ]
    shares = [None, *map(_share, reached[1:], reached)]
    return [
        {"stage": stage, "value": value, "share": share}
        for stage, value, share in zip(FUNNEL_STAGES, reached, shares, strict=True)
    ]


def _place(stage: Stage, furthest: int | None) -> int:
    """A deal is only at Won while it's won, so one put there by mistake doesn't count."""
    if stage == Stage.WON:
        return FUNNEL_STAGES.index(Stage.WON)
    return furthest or 0  # One that was never in an open stage counts at New.


def _share(value: int, before: int) -> int:
    """A whole percentage, with halves rounded up."""
    return (200 * value + before) // (2 * before) if before else 0
