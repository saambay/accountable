from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from api import add_contact, add_deal, add_organization, edit, error, get
from conftest import Clock


def test_add_and_read_a_deal(client: TestClient) -> None:
    organization = add_organization(client)
    contact = add_contact(client)

    added = add_deal(
        client,
        organization_id=organization["id"],
        contact_id=contact["id"],
        stage="Proposal",
        value=20_000,
        probability=60,
        close_date="2026-08-01",
    )

    assert added == {
        "id": added["id"],
        "name": "Yearly plan",
        "organization_id": organization["id"],
        "organization_name": "Northwind Traders",
        "contact_id": contact["id"],
        "contact_name": "Sam Rivera",
        "stage": "Proposal",
        "value": 20_000,
        "probability": 60,
        "close_date": "2026-08-01",
        "expected_close_date": None,
        "is_late": False,
        "activity_count": 0,
        "stage_change_count": 0,
        "created_at": added["created_at"],
        "updated_at": added["created_at"],
    }
    assert get(client, "/deals") == [added]
    assert get(client, f"/deals/{added['id']}") == added


def test_a_deal_starts_at_new_and_closes_in_30_days(client: TestClient) -> None:
    added = add_deal(client)

    assert (added["stage"], added["probability"]) == ("New", 10)
    assert added["close_date"] == "2026-07-15"
    assert (added["organization_id"], added["contact_id"]) == (None, None)


@pytest.mark.parametrize("field", ["name", "stage", "value", "probability", "close_date"])
def test_required_fields_cannot_be_emptied(client: TestClient, field: str) -> None:
    deal = add_deal(client)

    response = client.patch(f"/api/deals/{deal['id']}", json={field: None})

    label = field.replace("_", " ").capitalize()
    assert error(response, 422)["fields"] == {field: f"{label} is required."}


def test_a_name_and_a_value_are_required(client: TestClient) -> None:
    problem = error(client.post("/api/deals", json={}), 422)

    assert problem["fields"] == {"name": "Name is required.", "value": "Value is required."}


@pytest.mark.parametrize("value", [0, 999_999_999_999])
def test_the_smallest_and_largest_values_are_accepted(client: TestClient, value: int) -> None:
    assert add_deal(client, value=value)["value"] == value


@pytest.mark.parametrize(
    ("value", "message"),
    [
        (-1, "Value can't be less than 0."),
        (1_000_000_000_000, "Value can't be more than 999,999,999,999."),
        (10**30, "Value can't be more than 999,999,999,999."),
        (12.5, "Value must be a whole number."),
        ("12500", "Value must be a whole number."),
        (True, "Value must be a whole number."),
    ],
)
def test_other_values_are_refused(client: TestClient, value: object, message: str) -> None:
    response = client.post("/api/deals", json={"name": "Yearly plan", "value": value})

    assert error(response, 422)["fields"] == {"value": message}


CHECK_THE_YEAR = "Check the year: it has to be from 1900 to 2100."


@pytest.mark.parametrize(
    ("close_date", "message"),
    [
        ("0026-06-15", CHECK_THE_YEAR),
        ("1899-12-31", CHECK_THE_YEAR),
        ("2101-01-01", CHECK_THE_YEAR),
        (0, "Close date must be a date."),
        ("0", "Close date must be a date."),
        ("2026-02-30", "Close date must be a date."),
    ],
)
def test_impossible_close_dates_are_refused(
    client: TestClient, close_date: object, message: str
) -> None:
    deal = add_deal(client)

    for response in (
        client.post("/api/deals", json={"name": "Plan", "value": 1, "close_date": close_date}),
        client.patch(f"/api/deals/{deal['id']}", json={"close_date": close_date}),
    ):
        assert error(response, 422)["fields"] == {"close_date": message}


@pytest.mark.parametrize("close_date", ["1900-01-01", "2100-12-31"])
def test_the_first_and_last_close_dates_are_accepted(client: TestClient, close_date: str) -> None:
    assert add_deal(client, close_date=close_date)["close_date"] == close_date


def test_links_can_be_cleared(client: TestClient) -> None:
    organization = add_organization(client)
    contact = add_contact(client)
    deal = add_deal(client, organization_id=organization["id"], contact_id=contact["id"])

    cleared = edit(client, f"/deals/{deal['id']}", organization_id=None, contact_id=None)

    assert (cleared["organization_name"], cleared["contact_name"]) == (None, None)


def test_links_to_missing_records_are_refused(client: TestClient) -> None:
    deal = add_deal(client)
    links = {"organization_id": 99, "contact_id": 99}

    for response in (
        client.post("/api/deals", json={"name": "Yearly plan", "value": 1} | links),
        client.patch(f"/api/deals/{deal['id']}", json=links),
    ):
        assert error(response, 422)["fields"] == {
            "organization_id": "That organization doesn't exist. It may have been deleted.",
            "contact_id": "That contact doesn't exist. It may have been deleted.",
        }
    assert get(client, "/deals") == [deal]


def test_an_open_deal_is_late_the_day_after_its_close_date(
    client: TestClient, clock: Clock
) -> None:
    deal = add_deal(client, close_date="2026-06-15")
    assert deal["is_late"] is False

    clock.set(datetime(2026, 6, 16, 0, 0))

    assert get(client, f"/deals/{deal['id']}")["is_late"] is True
    assert get(client, "/deals")[0]["is_late"] is True


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_won_or_lost_deal_is_never_late(client: TestClient, stage: str) -> None:
    deal = add_deal(client, stage=stage, close_date="2026-06-01")

    assert deal["close_date"] == "2026-06-01"
    assert deal["is_late"] is False
