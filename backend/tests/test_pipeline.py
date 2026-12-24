from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from api import Record, add_contact, add_deal, add_organization, data, edit, error, get
from conftest import Clock


def move(client: TestClient, deal: Record, stage: str, before: Record | None = None) -> Record:
    body = {"stage": stage, "before_deal_id": before and before["id"]}
    return data(client.post(f"/api/deals/{deal['id']}/move", json=body))


def column(client: TestClient, stage: str) -> list[str]:
    columns = {column["stage"]: column["deals"] for column in get(client, "/pipeline")}
    return [deal["name"] for deal in columns[stage]]


def add_column(client: TestClient, stage: str, names: str) -> list[Record]:
    """Adds a deal for each letter, in order from the top of the column."""
    return [add_deal(client, name=name, stage=stage) for name in reversed(names)][::-1]


def test_the_board_has_a_column_for_each_stage_in_order(client: TestClient) -> None:
    organization = add_organization(client)
    deal = add_deal(client, organization_id=organization["id"], close_date="2026-06-14")

    board = get(client, "/pipeline")

    assert [column["stage"] for column in board] == [
        "New",
        "Qualified",
        "Proposal",
        "Negotiation",
        "Won",
        "Lost",
    ]
    assert board[0]["deals"] == [deal]
    assert (deal["organization_name"], deal["is_late"]) == ("Northwind Traders", True)
    assert all(column["deals"] == [] for column in board[1:])


@pytest.mark.parametrize(
    ("before", "order"), [(0, "XABC"), (1, "AXBC"), (2, "ABXC"), (None, "ABCX")]
)
def test_a_card_can_be_dropped_anywhere_in_another_column(
    client: TestClient, before: int | None, order: str
) -> None:
    cards = add_column(client, "Proposal", "ABC")
    card = add_deal(client, name="X")

    moved = move(client, card, "Proposal", None if before is None else cards[before])

    assert moved["stage"] == "Proposal"
    assert "".join(column(client, "Proposal")) == order
    assert column(client, "New") == []


def test_a_card_can_be_dropped_into_an_empty_column(client: TestClient) -> None:
    move(client, add_deal(client, name="X"), "Lost")

    assert column(client, "Lost") == ["X"]


@pytest.mark.parametrize(
    ("card", "before", "order"),
    [
        ("D", "A", "DABC"),
        ("C", "B", "ACBD"),
        ("A", "D", "BCAD"),
        ("A", None, "BCDA"),
        ("B", "B", "ABCD"),
        ("B", "C", "ABCD"),
    ],
)
def test_a_card_can_be_moved_up_and_down_its_own_column(
    client: TestClient, card: str, before: str | None, order: str
) -> None:
    cards = dict(zip("ABCD", add_column(client, "New", "ABCD"), strict=True))

    move(client, cards[card], "New", cards.get(before))

    assert "".join(column(client, "New")) == order


def test_moves_add_up(client: TestClient) -> None:
    a, b, c = add_column(client, "New", "ABC")

    move(client, c, "New", a)
    move(client, a, "New")
    move(client, b, "Qualified")
    move(client, b, "New", a)

    assert column(client, "New") == ["C", "B", "A"]


def test_the_order_is_right_when_older_won_deals_are_hidden(client: TestClient) -> None:
    a, _hidden, b = add_column(client, "Won", "AHB")
    edit(client, f"/deals/{_hidden['id']}", close_date="2025-01-01")
    assert column(client, "Won") == ["A", "B"]

    move(client, add_deal(client, name="X"), "Won", b)
    assert column(client, "Won") == ["A", "X", "B"]

    move(client, add_deal(client, name="Y"), "Won")
    assert column(client, "Won") == ["A", "X", "B", "Y"]

    move(client, b, "Won", a)
    assert column(client, "Won") == ["B", "A", "X", "Y"]


def test_a_move_within_a_column_changes_only_its_place(client: TestClient) -> None:
    contact = add_contact(client)
    card = add_deal(client, stage="Proposal", probability=60, contact_id=contact["id"])
    add_deal(client, stage="Proposal")
    timeline = get(client, f"/deals/{card['id']}/timeline")

    assert move(client, card, "Proposal") == card
    assert get(client, f"/deals/{card['id']}/timeline") == timeline


def test_a_new_deal_goes_to_the_top(client: TestClient) -> None:
    add_column(client, "Qualified", "AB")

    add_deal(client, name="X", stage="Qualified")

    assert column(client, "Qualified") == ["X", "A", "B"]


def test_a_deal_whose_stage_was_edited_goes_to_the_top(client: TestClient) -> None:
    add_column(client, "Qualified", "AB")
    card = add_deal(client, name="X")

    edit(client, f"/deals/{card['id']}", stage="Qualified")

    assert column(client, "Qualified") == ["X", "A", "B"]


def test_an_edit_that_keeps_the_stage_keeps_the_place(client: TestClient) -> None:
    _, b = add_column(client, "New", "AB")

    edit(client, f"/deals/{b['id']}", value=1, stage="New")

    assert column(client, "New") == ["A", "B"]


def test_dropping_above_a_card_that_has_left_the_column_changes_nothing(
    client: TestClient,
) -> None:
    target, _ = add_column(client, "Proposal", "AB")
    card = add_deal(client, name="X")
    move(client, target, "Negotiation")
    board = get(client, "/pipeline")

    for before in (target["id"], card["id"], 99):
        body = {"stage": "Proposal", "before_deal_id": before}
        problem = error(client.post(f"/api/deals/{card['id']}/move", json=body), 409)
        assert problem["message"] == (
            "The card you dropped this above isn't in that column any more. "
            "Refresh the page and try again."
        )
    assert get(client, "/pipeline") == board


def test_a_move_needs_a_deal_and_a_stage(client: TestClient) -> None:
    card = add_deal(client)

    error(client.post("/api/deals/99/move", json={"stage": "Won", "before_deal_id": None}), 404)
    problem = error(client.post(f"/api/deals/{card['id']}/move", json={}), 422)

    assert problem["fields"] == {
        "stage": "Stage is required.",
        "before_deal_id": "Before deal is required.",
    }


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_closed_columns_cover_the_last_90_days(
    client: TestClient, clock: Clock, stage: str
) -> None:
    add_deal(client, name="91 days ago", stage=stage, close_date="2026-03-16")
    add_deal(client, name="90 days ago", stage=stage, close_date="2026-03-17")
    add_deal(client, name="today", stage=stage)
    assert column(client, stage) == ["today", "90 days ago"]

    clock.set(datetime(2026, 6, 16, 0, 0))

    assert column(client, stage) == ["today"]


def test_open_columns_show_old_deals_too(client: TestClient) -> None:
    add_deal(client, name="very late", close_date="2020-01-01")

    assert column(client, "New") == ["very late"]
