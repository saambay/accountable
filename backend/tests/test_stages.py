"""The rules in the spec's "Stages and probability", through the API as the app uses them.

Today is 15 June 2026, so a deal's usual close date is 15 July.
"""

from collections.abc import Callable
from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from api import Record, add_contact, add_deal, data, edit, error, get
from conftest import Clock

TODAY = "2026-06-15"
EXPECTED = "2026-09-01"

Change = Callable[[TestClient, Record, str], Record]


def by_editing(client: TestClient, deal: Record, stage: str) -> Record:
    return edit(client, f"/deals/{deal['id']}", stage=stage)


def by_moving(client: TestClient, deal: Record, stage: str) -> Record:
    move = {"stage": stage, "before_deal_id": None}
    return data(client.post(f"/api/deals/{deal['id']}/move", json=move))


both_ways = pytest.mark.parametrize("change", [by_editing, by_moving])


def dates(deal: Record) -> tuple[str, str | None]:
    return deal["close_date"], deal["expected_close_date"]


def entries(client: TestClient, address: str) -> list[tuple[str, str | None, str]]:
    timeline = get(client, f"{address}/timeline")
    return [(entry["kind"], entry["from_value"], entry["to_value"]) for entry in timeline]


@both_ways
@pytest.mark.parametrize(
    ("stage", "probability"),
    [
        ("New", 10),
        ("Qualified", 25),
        ("Proposal", 50),
        ("Negotiation", 75),
        ("Won", 100),
        ("Lost", 0),
    ],
)
def test_each_stage_sets_its_usual_probability(
    client: TestClient, change: Change, stage: str, probability: int
) -> None:
    start = "Qualified" if stage == "New" else "New"
    deal = add_deal(client, stage=start, probability=42)

    changed = change(client, deal, stage)

    assert (changed["stage"], changed["probability"]) == (stage, probability)
    assert add_deal(client, stage=stage)["probability"] == probability


@both_ways
def test_between_open_stages_the_close_date_stays(client: TestClient, change: Change) -> None:
    deal = add_deal(client, close_date=EXPECTED)

    assert dates(change(client, deal, "Negotiation")) == (EXPECTED, None)


@both_ways
@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_closing_a_deal_remembers_its_expected_date(
    client: TestClient, change: Change, stage: str
) -> None:
    deal = add_deal(client, close_date=EXPECTED)

    assert dates(change(client, deal, stage)) == (TODAY, EXPECTED)


@both_ways
@pytest.mark.parametrize(("first", "second"), [("Won", "Lost"), ("Lost", "Won")])
def test_between_won_and_lost_the_remembered_date_is_kept(
    client: TestClient, clock: Clock, change: Change, first: str, second: str
) -> None:
    deal = change(client, add_deal(client, close_date=EXPECTED), first)
    clock.set(datetime(2026, 6, 20, 12))

    assert dates(change(client, deal, second)) == ("2026-06-20", EXPECTED)


@both_ways
@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_reopening_a_deal_brings_its_expected_date_back(
    client: TestClient, change: Change, stage: str
) -> None:
    deal = change(client, add_deal(client, close_date=EXPECTED), stage)

    assert dates(change(client, deal, "Proposal")) == (EXPECTED, None)


@both_ways
@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_reopening_a_deal_with_no_remembered_date_gives_it_30_days(
    client: TestClient, change: Change, stage: str
) -> None:
    deal = add_deal(client, stage=stage, close_date="2026-01-10")

    assert dates(change(client, deal, "New")) == ("2026-07-15", None)


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_adding_a_closed_deal_closes_it_today(client: TestClient, stage: str) -> None:
    assert dates(add_deal(client, stage=stage)) == (TODAY, None)


@both_ways
def test_winning_a_deal_makes_its_main_contact_a_customer(
    client: TestClient, change: Change
) -> None:
    contact = add_contact(client, status="Qualified")
    deal = add_deal(client, contact_id=contact["id"])

    change(client, deal, "Won")

    assert get(client, f"/contacts/{contact['id']}")["status"] == "Customer"
    assert ("status_changed", "Qualified", "Customer") in entries(
        client, f"/contacts/{contact['id']}"
    )


def test_adding_a_won_deal_makes_its_main_contact_a_customer(client: TestClient) -> None:
    contact = add_contact(client)

    add_deal(client, contact_id=contact["id"], stage="Won")

    assert get(client, f"/contacts/{contact['id']}")["status"] == "Customer"


def test_an_edit_that_wins_a_deal_and_changes_its_contact_uses_the_new_one(
    client: TestClient,
) -> None:
    old = add_contact(client)
    new = add_contact(client, name="Alex Kim")
    deal = add_deal(client, contact_id=old["id"])

    edit(client, f"/deals/{deal['id']}", stage="Won", contact_id=new["id"])

    assert get(client, f"/contacts/{old['id']}")["status"] == "Lead"
    assert get(client, f"/contacts/{new['id']}")["status"] == "Customer"


@both_ways
def test_a_contact_who_is_already_a_customer_gets_no_entry(
    client: TestClient, change: Change
) -> None:
    contact = add_contact(client, status="Customer")
    deal = add_deal(client, contact_id=contact["id"])

    change(client, deal, "Won")

    kinds = [kind for kind, *_ in entries(client, f"/contacts/{contact['id']}")]
    assert "status_changed" not in kinds


@both_ways
def test_losing_a_deal_leaves_its_contact_alone(client: TestClient, change: Change) -> None:
    contact = add_contact(client)

    change(client, add_deal(client, contact_id=contact["id"]), "Lost")

    assert get(client, f"/contacts/{contact['id']}")["status"] == "Lead"


@both_ways
def test_moving_a_deal_out_of_won_keeps_its_contact_a_customer(
    client: TestClient, change: Change
) -> None:
    contact = add_contact(client)
    deal = add_deal(client, contact_id=contact["id"], stage="Won")

    change(client, deal, "Negotiation")

    assert get(client, f"/contacts/{contact['id']}")["status"] == "Customer"


def test_changing_the_contact_of_a_won_deal_does_not_make_them_a_customer(
    client: TestClient,
) -> None:
    contact = add_contact(client)
    deal = add_deal(client, stage="Won")

    edit(client, f"/deals/{deal['id']}", contact_id=contact["id"])

    assert get(client, f"/contacts/{contact['id']}")["status"] == "Lead"


@both_ways
def test_a_stage_change_is_recorded_in_the_timeline(client: TestClient, change: Change) -> None:
    deal = add_deal(client, stage="Proposal")

    changed = change(client, deal, "Negotiation")

    assert changed["stage_change_count"] == 1
    assert entries(client, f"/deals/{deal['id']}") == [
        ("stage_changed", "Proposal", "Negotiation"),
        ("deal_added", None, "Proposal"),
    ]


def test_choices_made_in_the_same_edit_are_kept(client: TestClient) -> None:
    deal = add_deal(client, close_date=EXPECTED)
    address = f"/deals/{deal['id']}"

    opened = edit(client, address, stage="Proposal", probability=65, close_date="2026-10-01")
    assert (opened["probability"], opened["close_date"]) == (65, "2026-10-01")

    won = edit(client, address, stage="Won", close_date="2026-06-10")
    assert dates(won) == ("2026-06-10", "2026-10-01")

    reopened = edit(client, address, stage="New", close_date="2026-12-01")
    assert dates(reopened) == ("2026-12-01", None)


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_closed_deal_has_a_fixed_probability(client: TestClient, stage: str) -> None:
    opened = add_deal(client)
    closed = add_deal(client, stage=stage)
    message = f"Probability can't be changed on a {stage.lower()} deal."

    for response in (
        client.post(
            "/api/deals", json={"name": "Plan", "value": 1, "stage": stage, "probability": 50}
        ),
        client.patch(f"/api/deals/{opened['id']}", json={"stage": stage, "probability": 50}),
        client.patch(f"/api/deals/{closed['id']}", json={"probability": 50}),
    ):
        assert error(response, 422) == {"message": message, "fields": {"probability": message}}
    assert get(client, f"/deals/{opened['id']}") == opened
    assert get(client, f"/deals/{closed['id']}") == closed

    unchanged = edit(client, f"/deals/{closed['id']}", probability=closed["probability"])
    assert unchanged["probability"] == closed["probability"]


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_closed_deal_cannot_close_in_the_future(client: TestClient, stage: str) -> None:
    opened = add_deal(client)
    closed = add_deal(client, stage=stage)
    tomorrow = "2026-06-16"
    message = f"The close date of a {stage.lower()} deal can't be in the future."

    for response in (
        client.post(
            "/api/deals", json={"name": "Plan", "value": 1, "stage": stage, "close_date": tomorrow}
        ),
        client.patch(f"/api/deals/{opened['id']}", json={"stage": stage, "close_date": tomorrow}),
        client.patch(f"/api/deals/{closed['id']}", json={"close_date": tomorrow}),
    ):
        assert error(response, 422)["fields"] == {"close_date": message}
    assert edit(client, f"/deals/{closed['id']}", close_date=TODAY)["close_date"] == TODAY


def test_the_close_date_of_a_closed_deal_can_be_edited(client: TestClient) -> None:
    deal = by_editing(client, add_deal(client, close_date=EXPECTED), "Won")

    edited = edit(client, f"/deals/{deal['id']}", close_date="2026-05-31")

    assert dates(edited) == ("2026-05-31", EXPECTED)


def test_saving_with_the_same_stage_changes_nothing_else(client: TestClient) -> None:
    contact = add_contact(client)
    deal = add_deal(client, stage="Proposal", probability=60, close_date=EXPECTED)

    edited = edit(client, f"/deals/{deal['id']}", stage="Proposal", contact_id=contact["id"])

    assert (edited["probability"], edited["close_date"]) == (60, EXPECTED)
    assert edited["stage_change_count"] == 0


@both_ways
def test_if_any_part_fails_nothing_is_saved(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, change: Change
) -> None:
    contact = add_contact(client)
    deal = add_deal(client, contact_id=contact["id"], close_date=EXPECTED)
    before = entries(client, f"/contacts/{contact['id']}")

    def fail(*_: object) -> None:
        raise RuntimeError("the last part failed")

    with monkeypatch.context() as patch:
        patch.setattr("app.contacts.rules.change_status", fail)
        with pytest.raises(RuntimeError, match="the last part failed"):
            change(client, deal, "Won")

    assert get(client, f"/deals/{deal['id']}") == deal
    assert get(client, f"/contacts/{contact['id']}")["status"] == "Lead"
    assert entries(client, f"/contacts/{contact['id']}") == before


def test_a_status_changed_by_hand_is_recorded(client: TestClient) -> None:
    contact = add_contact(client)
    address = f"/contacts/{contact['id']}"

    assert edit(client, address, status="Customer")["status_change_count"] == 1
    assert edit(client, address, status="Customer")["status_change_count"] == 1
    assert entries(client, address) == [("status_changed", "Lead", "Customer")]
