from datetime import UTC, date, datetime

import pytest
from fastapi.testclient import TestClient

from api import Record, add_activity, add_contact, add_deal, edit, get, remove
from app.stages import expected_revenue
from conftest import Clock

TODAY = date(2026, 6, 15)

Steps = list[tuple[date, str]]


def on(clock: Clock, day: date) -> None:
    clock.set(datetime(day.year, day.month, day.day, 12))


def add_history(
    client: TestClient, clock: Clock, name: str, value: int, steps: Steps, **last_changes: object
) -> Record:
    """Adds a deal and takes it through its stages, each on its own day."""
    (first_day, first_stage), *later = steps
    on(clock, first_day)
    deal = add_deal(client, name=name, value=value, stage=first_stage)
    for day, stage in later:
        on(clock, day)
        deal = edit(client, f"/deals/{deal['id']}", stage=stage)
    on(clock, TODAY)
    return edit(client, f"/deals/{deal['id']}", **last_changes) if last_changes else deal


def through_each_stage(last_stage: str, day: date) -> Steps:
    """Every stage in order, a week apart, ending on this day."""
    stages = ["New", "Qualified", "Proposal", "Negotiation", "Won"]
    path = stages[: stages.index(last_stage) + 1]
    weeks_before = reversed(range(len(path)))
    return [
        (date.fromordinal(day.toordinal() - 7 * weeks), stage)
        for weeks, stage in zip(weeks_before, path, strict=True)
    ]


@pytest.fixture
def hand_worked_deals(client: TestClient, clock: Clock) -> None:
    """The deals A to I in docs/plan.md, whose figures were worked out by hand."""
    spring = date(2026, 5, 1)

    def add(name: str, value: int, steps: Steps, **last_changes: object) -> None:
        add_history(client, clock, name, value, steps, **last_changes)

    add("A", 10_000, [(spring, "New")], close_date="2026-07-01")
    add(
        "B",
        20_000,
        through_each_stage("Proposal", spring),
        probability=60,
        close_date="2026-06-14",
    )
    add("C", 30_001, through_each_stage("Negotiation", spring), close_date="2026-08-01")
    add("D", 40_000, through_each_stage("Won", date(2026, 6, 1)))
    add("E", 50_000, through_each_stage("Won", date(2025, 7, 1)))
    add("F", 60_000, through_each_stage("Won", date(2025, 6, 30)))
    add("G", 70_000, [(date(2026, 4, 1), "New"), (date(2026, 4, 8), "Qualified"), (spring, "Lost")])
    add("H", 5_000, [(spring, "Lost")])
    add(
        "I",
        8_000,
        [(spring, "New"), (date(2026, 5, 2), "Won"), (date(2026, 5, 3), "Qualified")],
        close_date="2026-07-01",
    )


@pytest.mark.usefixtures("hand_worked_deals")
def test_the_key_figures(client: TestClient) -> None:
    dashboard = get(client, "/dashboard")

    assert dashboard["revenue_this_month"] == 40_000
    assert dashboard["deals_won_this_month"] == 1
    assert dashboard["open_value"] == 68_001
    assert dashboard["expected_revenue"] == 37_501
    assert (dashboard["open_deals"], dashboard["late_deals"]) == (4, 1)


@pytest.mark.usefixtures("hand_worked_deals")
def test_the_last_twelve_months(client: TestClient) -> None:
    months = get(client, "/dashboard")["months"]

    assert months[0] == {"month": "2025-07", "revenue": 50_000, "deals_won": 1}
    assert months[-1] == {"month": "2026-06", "revenue": 40_000, "deals_won": 1}
    assert [month["month"] for month in months[1:-1]] == [
        "2025-08",
        "2025-09",
        "2025-10",
        "2025-11",
        "2025-12",
        "2026-01",
        "2026-02",
        "2026-03",
        "2026-04",
        "2026-05",
    ]
    assert all((month["revenue"], month["deals_won"]) == (0, 0) for month in months[1:-1])


@pytest.mark.usefixtures("hand_worked_deals")
def test_the_funnel(client: TestClient) -> None:
    assert get(client, "/dashboard")["funnel"] == [
        {"stage": "New", "value": 293_001, "share": None},
        {"stage": "Qualified", "value": 278_001, "share": 95},
        {"stage": "Proposal", "value": 200_001, "share": 72},
        {"stage": "Negotiation", "value": 180_001, "share": 90},
        {"stage": "Won", "value": 150_000, "share": 83},
    ]


def test_with_no_data_every_figure_is_zero(client: TestClient) -> None:
    dashboard = get(client, "/dashboard")

    months = dashboard.pop("months")
    assert len(months) == 12
    assert all((month["revenue"], month["deals_won"]) == (0, 0) for month in months)
    funnel = dashboard.pop("funnel")
    assert [(step["value"], step["share"]) for step in funnel] == [(0, None)] + [(0, 0)] * 4
    assert dashboard == {
        "revenue_this_month": 0,
        "deals_won_this_month": 0,
        "open_value": 0,
        "expected_revenue": 0,
        "open_deals": 0,
        "late_deals": 0,
        "follow_ups": [],
        "recent_activity": [],
    }


@pytest.mark.parametrize(
    ("deals", "expected"),
    [
        ([], 0),
        ([(1, 50)], 1),  # Python's own rounding would make this 0
        ([(1, 49)], 0),
        ([(1, 25), (1, 25)], 1),  # Added up first, then rounded
        ([(3, 50)], 2),
        ([(999_999_999_999, 99)], 989_999_999_999),
    ],
)
def test_expected_revenue_is_added_up_and_then_rounded_halves_up(
    deals: list[tuple[int, int]], expected: int
) -> None:
    assert expected_revenue(deals) == expected


def test_a_won_deal_counts_in_the_month_of_its_close_date(client: TestClient) -> None:
    deal = add_deal(client, value=900, stage="Won")

    edit(client, f"/deals/{deal['id']}", close_date="2026-05-31")

    dashboard = get(client, "/dashboard")
    assert [month["revenue"] for month in dashboard["months"][-2:]] == [900, 0]
    assert dashboard["revenue_this_month"] == 0


def test_the_month_is_this_computers_and_not_utcs(
    new_york: None, client: TestClient, clock: Clock
) -> None:
    clock.set(datetime(2026, 7, 1, 3, 59, tzinfo=UTC))
    add_deal(client, value=900, stage="Won")

    dashboard = get(client, "/dashboard")

    assert dashboard["months"][-1] == {"month": "2026-06", "revenue": 900, "deals_won": 1}


def test_an_open_deal_is_late_from_the_day_after_its_close_date(client: TestClient) -> None:
    add_deal(client, close_date="2026-06-15")
    assert get(client, "/dashboard")["late_deals"] == 0

    add_deal(client, close_date="2026-06-14")
    assert get(client, "/dashboard")["late_deals"] == 1


def test_a_share_of_exactly_half_a_percent_is_rounded_up(client: TestClient) -> None:
    add_deal(client, value=7)
    add_deal(client, value=1, stage="Qualified")

    # 1 of 8 is 12.5%, which Python's own rounding would make 12
    assert get(client, "/dashboard")["funnel"][1]["share"] == 13


def test_the_months_run_back_over_a_new_year(client: TestClient, clock: Clock) -> None:
    clock.set(datetime(2028, 1, 31, 12))

    months = [month["month"] for month in get(client, "/dashboard")["months"]]

    assert (months[0], months[-2], months[-1]) == ("2027-02", "2027-12", "2028-01")


@pytest.mark.parametrize(
    ("stages", "reached"),
    [
        (["Proposal"], "Proposal"),  # So it counts in New and Qualified too
        (["Negotiation", "New"], "Negotiation"),  # The furthest, not the latest
        (["Proposal", "Lost"], "Proposal"),
        (["Won", "Lost"], "New"),  # Never in an open stage
        (["Lost", "Won"], "Won"),
    ],
)
def test_a_deal_counts_at_its_furthest_stage_and_every_one_before(
    client: TestClient, stages: list[str], reached: str
) -> None:
    deal = add_deal(client, value=100, stage=stages[0])
    for stage in stages[1:]:
        edit(client, f"/deals/{deal['id']}", stage=stage)

    funnel = get(client, "/dashboard")["funnel"]

    assert [step["stage"] for step in funnel if step["value"] == 100][-1] == reached
    values = [step["value"] for step in funnel]
    assert values == sorted(values, reverse=True)


def test_the_funnel_uses_a_deals_value_now(client: TestClient) -> None:
    deal = add_deal(client, value=100)

    edit(client, f"/deals/{deal['id']}", value=250)

    assert get(client, "/dashboard")["funnel"][0]["value"] == 250


def test_follow_ups_are_every_task_not_done_oldest_first(client: TestClient) -> None:
    contact = add_contact(client)
    deal = add_deal(client, stage="Proposal")
    add_activity(client, deal_id=deal["id"], description="No follow-up")
    later = add_activity(client, contact_id=contact["id"], follow_up_date="2026-06-16")
    today = add_activity(client, deal_id=deal["id"], follow_up_date="2026-06-15")
    overdue = add_activity(client, contact_id=contact["id"], follow_up_date="2026-06-14")
    add_activity(client, deal_id=deal["id"], follow_up_date="2026-06-01", done=True)

    follow_ups = get(client, "/dashboard")["follow_ups"]

    assert follow_ups == [
        overdue | {"deal_stage": None},
        today | {"deal_stage": "Proposal"},
        later | {"deal_stage": None},
    ]
    assert [task["follow_up_status"] for task in follow_ups] == ["Overdue", "Today", "Upcoming"]


def test_a_follow_up_stays_after_its_deal_is_won_until_it_is_done(client: TestClient) -> None:
    deal = add_deal(client)
    task = add_activity(client, deal_id=deal["id"], follow_up_date="2026-06-20")
    edit(client, f"/deals/{deal['id']}", stage="Won")

    [shown] = get(client, "/dashboard")["follow_ups"]
    assert (shown["id"], shown["deal_name"], shown["deal_stage"]) == (
        task["id"],
        "Yearly plan",
        "Won",
    )

    edit(client, f"/activities/{task['id']}", done=True)
    assert get(client, "/dashboard")["follow_ups"] == []

    edit(client, f"/activities/{task['id']}", done=False)
    assert get(client, "/dashboard")["follow_ups"] == [shown]


def test_recent_activity_is_the_latest_six_of_every_kind(client: TestClient, clock: Clock) -> None:
    contact = add_contact(client)
    clock.set(datetime(2026, 6, 15, 12, 1))
    deal = add_deal(client, contact_id=contact["id"])
    for minute in range(2, 6):
        clock.set(datetime(2026, 6, 15, 12, minute))
        add_activity(client, contact_id=contact["id"], description=f"Call {minute}")
    clock.set(datetime(2026, 6, 15, 12, 6))
    edit(client, f"/deals/{deal['id']}", stage="Won")

    recent = get(client, "/dashboard")["recent_activity"]

    # The deal being added is seventh, so it isn't here.
    assert [entry["to_value"] or entry["description"] for entry in recent] == [
        "Customer",
        "Won",
        "Call 5",
        "Call 4",
        "Call 3",
        "Call 2",
    ]
    assert (recent[0]["contact_id"], recent[0]["contact_name"]) == (contact["id"], "Sam Rivera")
    assert (recent[1]["deal_id"], recent[1]["deal_name"]) == (deal["id"], "Yearly plan")


def test_recent_activity_goes_by_when_it_happened(client: TestClient) -> None:
    deal = add_deal(client)
    add_activity(client, deal_id=deal["id"], occurred_at="2026-06-01T09:00:00Z")

    recent = get(client, "/dashboard")["recent_activity"]

    assert [entry["kind"] for entry in recent] == ["deal_added", "activity"]


def test_a_deleted_deal_leaves_every_figure(client: TestClient) -> None:
    empty = get(client, "/dashboard")
    deal = add_deal(client, stage="Won")
    add_activity(client, deal_id=deal["id"], follow_up_date="2026-06-20")
    assert get(client, "/dashboard") != empty

    remove(client, f"/deals/{deal['id']}")

    assert get(client, "/dashboard") == empty
