from collections import Counter
from collections.abc import Iterator
from datetime import UTC, date, datetime, timedelta
from itertools import pairwise
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError

from api import Record, add_organization, get, remove
from app.contacts.schemas import NewContact
from app.database import create_tables, reading, writing
from app.deals.schemas import NewDeal
from app.main import app
from app.organizations.schemas import NewOrganization
from app.sample_data import clear_all, load_on_first_start, load_sample_data
from app.tables import app_meta, metadata
from conftest import Clock

OPEN = ["New", "Qualified", "Proposal", "Negotiation"]

AWKWARD_MOMENTS = [
    datetime(2026, 12, 24, 10),
    datetime(2026, 6, 1, 0, 1),  # This month's won deals can only close today
    datetime(2026, 8, 31, 23, 59),
    datetime(2028, 2, 29, 8),
    datetime(2027, 3, 31, 12),
    datetime(2027, 1, 1, 0, 0),
]


@pytest.fixture(params=AWKWARD_MOMENTS, ids=lambda moment: f"{moment:%Y-%m-%d %H.%M}")
def now(request: pytest.FixtureRequest, client: TestClient, clock: Clock) -> datetime:
    """The sample data, loaded at an awkward moment."""
    clock.set(request.param)
    load_sample_data()
    return request.param


@pytest.fixture
def new_app(temporary_database: Path, clock: Clock) -> Iterator[TestClient]:
    """The app started for the first time, with no database yet."""
    with started() as client:
        yield client


def started() -> TestClient:
    return TestClient(app, base_url="http://127.0.0.1:8000")


def counts(client: TestClient) -> list[int]:
    return [len(get(client, address)) for address in ("/organizations", "/contacts", "/deals")]


def rows() -> dict[str, int]:
    """How many rows each table has."""
    with reading() as connection:
        return {
            table.name: connection.execute(select(func.count()).select_from(table)).scalar_one()
            for table in metadata.sorted_tables
        }


def moment(entry: Record) -> datetime:
    return datetime.fromisoformat(entry["occurred_at"])


def recorded(timeline: list[Record], *kinds: str) -> list[Record]:
    """What the app recorded, oldest first."""
    return [entry for entry in reversed(timeline) if entry["kind"] in kinds]


def test_it_has_the_records_the_spec_asks_for(now: datetime, client: TestClient) -> None:
    organizations = get(client, "/organizations")
    contacts = get(client, "/contacts")
    deals = get(client, "/deals")

    assert (len(organizations), len(contacts), len(deals)) == (15, 40, 45)
    assert len({organization["industry"] for organization in organizations}) >= 6
    assert {contact["status"] for contact in contacts} == {"Lead", "Qualified", "Customer"}
    assert {deal["stage"] for deal in deals} == {*OPEN, "Won", "Lost"}
    assert sum(deal["activity_count"] > 0 for deal in deals) > len(deals) * 0.8
    for kind, records in (("organizations", organizations), ("contacts", contacts)):
        assert len({record["name"] for record in records}) == len(records), kind


def test_open_deals_close_within_three_months_and_a_few_are_late(
    now: datetime, client: TestClient
) -> None:
    open_deals = [deal for deal in get(client, "/deals") if deal["stage"] in OPEN]
    close_dates = [date.fromisoformat(deal["close_date"]) for deal in open_deals]

    assert 3 <= sum(deal["is_late"] for deal in open_deals) <= 5
    assert max(close_dates) <= now.date() + timedelta(days=92)
    # Something closes in each of the next three months
    for month in range(3):
        start = now.date() + timedelta(days=30 * month)
        assert any(start <= day <= start + timedelta(days=31) for day in close_dates)


def test_the_dashboard_looks_alive(now: datetime, client: TestClient) -> None:
    dashboard = get(client, "/dashboard")
    today = now.date()

    assert all(month["deals_won"] > 0 for month in dashboard["months"])
    revenue = [month["revenue"] for month in dashboard["months"]]
    changes = [after > before for before, after in pairwise(revenue)]
    assert changes.count(True) >= 4  # Ups
    assert changes.count(False) >= 4  # And downs
    funnel = [step["value"] for step in dashboard["funnel"]]
    assert funnel == sorted(set(funnel), reverse=True)  # Narrower at every step

    follow_ups = dashboard["follow_ups"]
    assert len(follow_ups) > 8  # So the button for the rest has something to show
    assert set(Counter(task["follow_up_status"] for task in follow_ups)) == {
        "Overdue",
        "Today",
        "Upcoming",
    }
    due = [date.fromisoformat(task["follow_up_date"]) for task in follow_ups]
    assert max(due) <= today + timedelta(days=14)
    assert {entry["kind"] for entry in dashboard["recent_activity"]} >= {
        "activity",
        "stage_changed",
    }


def test_every_deals_history_leads_to_its_stage(now: datetime, client: TestClient) -> None:
    for deal in get(client, "/deals"):
        timeline = get(client, f"/deals/{deal['id']}/timeline")
        history = recorded(timeline, "deal_added", "stage_changed")

        path = [entry["to_value"] for entry in history]
        assert [entry["kind"] for entry in history] == ["deal_added"] + ["stage_changed"] * (
            len(history) - 1
        )
        assert [entry["from_value"] for entry in history] == [None, *path[:-1]]
        assert path[-1] == deal["stage"]
        assert path[0] in OPEN
        assert timeline[-1]["kind"] == "deal_added"  # Nothing happened before it was added
        moments = [moment(entry) for entry in history]
        assert moments == sorted(set(moments))
        if deal["stage"] in ("Won", "Lost"):
            assert deal["close_date"] == moments[-1].astimezone().date().isoformat()
            remembered = date.fromisoformat(deal["expected_close_date"])
            assert abs(remembered - date.fromisoformat(deal["close_date"])) <= timedelta(days=30)


def test_every_contacts_history_leads_to_their_status(now: datetime, client: TestClient) -> None:
    for contact in get(client, "/contacts"):
        page = get(client, f"/contacts/{contact['id']}")
        timeline = get(client, f"/contacts/{contact['id']}/timeline")
        changes = recorded(timeline, "status_changed")

        path = [entry["to_value"] for entry in changes]
        assert [entry["from_value"] for entry in changes] == ["Lead", *path][: len(path)]
        assert contact["status"] == ["Lead", *path][-1]
        wins = [
            entry for entry in recorded(timeline, "stage_changed") if entry["to_value"] == "Won"
        ]
        assert len(wins) == sum(deal["stage"] == "Won" for deal in page["deals"])
        if wins:  # They became a customer with the first one
            assert path[-1] == "Customer"
            assert moment(changes[-1]) == moment(wins[0])
        assert timeline, f"Nothing has happened with {contact['name']}"
        assert datetime.fromisoformat(contact["created_at"]) <= moment(timeline[-1])


def test_a_win_comes_just_before_its_new_customer_as_when_a_card_is_moved(
    new_app: TestClient,
) -> None:
    [ines] = [person for person in get(new_app, "/contacts") if person["name"] == "Ines Calloway"]
    timeline = get(new_app, f"/contacts/{ines['id']}/timeline")

    history = [entry["to_value"] for entry in recorded(timeline, "stage_changed", "status_changed")]

    # The stage and the status have the same name here: Qualified
    assert history == ["Qualified", "Qualified", "Proposal", "Negotiation", "Won", "Customer"]


def test_nothing_has_happened_in_the_future(now: datetime, client: TestClient) -> None:
    latest = now.astimezone()

    with reading() as connection:
        for table in metadata.sorted_tables:
            for column in table.c:
                if column.name.endswith("_at"):
                    newest = connection.execute(select(func.max(column))).scalar_one()
                    assert newest <= latest, column

    for deal in get(client, "/deals"):
        for entry in get(client, f"/deals/{deal['id']}/timeline"):
            if entry["follow_up_date"]:
                happened = moment(entry).astimezone().date().isoformat()
                assert happened <= entry["follow_up_date"], entry


def test_today_is_this_computers_and_not_utcs(
    new_york: None, client: TestClient, clock: Clock
) -> None:
    clock.set(datetime(2026, 7, 1, 3, 59, tzinfo=UTC))  # Still 30 June in New York

    load_sample_data()

    dashboard = get(client, "/dashboard")
    due_today = [task["follow_up_date"] for task in dashboard["follow_ups"]][3:5]
    assert due_today == ["2026-06-30", "2026-06-30"]
    assert dashboard["months"][-1] == {"month": "2026-06", "revenue": 78_000, "deals_won": 2}


def test_every_record_could_have_been_typed_in(new_app: TestClient) -> None:
    kinds = (
        ("/organizations", NewOrganization),
        ("/contacts", NewContact),
        ("/deals", NewDeal),
    )
    for address, form in kinds:
        for record in get(new_app, address):
            typed = {field: record[field] for field in form.model_fields}
            assert form(**typed).model_dump(mode="json") == typed


def test_emails_and_websites_can_never_reach_anyone(new_app: TestClient) -> None:
    emails = [contact["email"] for contact in get(new_app, "/contacts") if contact["email"]]
    websites = [organization["website"] for organization in get(new_app, "/organizations")]

    assert len(emails) > 30
    assert all(email.endswith(("@example.com", ".example.com")) for email in emails)
    assert all(website.endswith(".example.com") for website in websites if website)


def test_each_column_has_the_deal_that_arrived_last_at_the_top(new_app: TestClient) -> None:
    def arrived(deal: Record) -> datetime:
        timeline = get(new_app, f"/deals/{deal['id']}/timeline")
        return moment(recorded(timeline, "deal_added", "stage_changed")[-1])

    for column in get(new_app, "/pipeline"):
        moments = [arrived(deal) for deal in column["deals"]]
        assert len(moments) >= 3
        assert moments == sorted(moments, reverse=True)


def test_it_loads_by_itself_the_first_time_only(new_app: TestClient) -> None:
    assert counts(new_app) == [15, 40, 45]
    organization = get(new_app, "/organizations")[0]
    remove(new_app, f"/organizations/{organization['id']}")

    with started() as restarted:
        assert counts(restarted) == [14, 40, 45]


def test_an_emptied_app_stays_empty_after_a_restart(new_app: TestClient) -> None:
    clear_all()

    assert counts(new_app) == [0, 0, 0]
    with started() as restarted:
        assert counts(restarted) == [0, 0, 0]
    assert rows() == dict.fromkeys(rows(), 0) | {"app_meta": 1}


def test_an_app_emptied_before_its_first_start_starts_empty(temporary_database: Path) -> None:
    clear_all()

    with started() as client:
        assert counts(client) == [0, 0, 0]


def test_resetting_replaces_everything(new_app: TestClient) -> None:
    before = rows()
    last_id = max(organization["id"] for organization in get(new_app, "/organizations"))
    add_organization(new_app, name="Typed in by hand")

    load_sample_data()

    assert rows() == before
    organizations = get(new_app, "/organizations")
    assert "Typed in by hand" not in {organization["name"] for organization in organizations}
    # So a browser tab left open can't change the wrong record
    assert min(organization["id"] for organization in organizations) > last_id


@pytest.fixture
def broken_database(temporary_database: Path) -> None:
    """A database that fails near the end of loading, when most of it has been added."""
    create_tables()
    with writing() as connection:
        connection.execute(
            text(
                "CREATE TRIGGER broken BEFORE INSERT ON events WHEN NEW.to_value = 'Customer' "
                "BEGIN SELECT RAISE(ABORT, 'broken'); END"
            )
        )


@pytest.mark.usefixtures("broken_database")
def test_a_failed_load_leaves_nothing_behind_and_can_be_tried_again() -> None:
    with pytest.raises(IntegrityError):
        load_on_first_start()
    assert set(rows().values()) == {0}

    with writing() as connection:
        connection.execute(text("DROP TRIGGER broken"))
    load_on_first_start()
    assert rows()["deals"] == 45


@pytest.mark.usefixtures("broken_database")
def test_a_failed_reset_keeps_what_was_there() -> None:
    clear_all()
    with started() as client:
        organization = add_organization(client)

        with pytest.raises(IntegrityError):
            load_sample_data()

        assert get(client, "/organizations") == [organization]


def test_the_database_says_that_it_has_been_set_up(temporary_database: Path) -> None:
    load_on_first_start()

    with reading() as connection:
        assert connection.execute(select(app_meta)).all() == [("sample_data", "loaded")]
