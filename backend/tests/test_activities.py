from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from api import add_activity, add_contact, add_deal, data, edit, error, get, remove
from conftest import Clock


def local(year: int, month: int, day: int, hour: int) -> str:
    """A time on this computer, as the browser sends it."""
    return datetime(year, month, day, hour).astimezone(UTC).isoformat()


def descriptions(client: TestClient, address: str) -> list[str | None]:
    return [entry["description"] for entry in get(client, f"{address}/timeline")]


def test_log_an_activity_on_a_contact(client: TestClient) -> None:
    contact = add_contact(client)

    added = add_activity(
        client,
        type="Email",
        contact_id=contact["id"],
        description=" Sent the price list ",
        occurred_at="2026-06-14T09:30:00+02:00",
        follow_up_date="2026-06-20",
    )

    assert added == {
        "kind": "activity",
        "id": added["id"],
        "type": "Email",
        "contact_id": contact["id"],
        "contact_name": "Sam Rivera",
        "deal_id": None,
        "deal_name": None,
        "description": "Sent the price list",
        "occurred_at": "2026-06-14T07:30:00Z",
        "follow_up_date": "2026-06-20",
        "follow_up_status": "Upcoming",
        "done": False,
        "from_value": None,
        "to_value": None,
    }
    assert get(client, f"/contacts/{contact['id']}/timeline") == [added]


def test_log_an_activity_on_a_deal(client: TestClient) -> None:
    deal = add_deal(client)

    added = add_activity(client, deal_id=deal["id"])

    assert (added["deal_name"], added["contact_id"]) == ("Yearly plan", None)
    assert get(client, f"/deals/{deal['id']}/timeline")[0] == added


def test_an_activity_happened_now_unless_it_says_otherwise(
    client: TestClient, clock: Clock
) -> None:
    clock.set(datetime(2026, 6, 15, 14, tzinfo=UTC))

    added = add_activity(client, contact_id=add_contact(client)["id"])

    assert added["occurred_at"] == "2026-06-15T14:00:00Z"
    assert (added["follow_up_date"], added["follow_up_status"]) == (None, None)


def test_an_activity_belongs_to_exactly_one_contact_or_deal(client: TestClient) -> None:
    contact, deal = add_contact(client), add_deal(client)
    activity = {"type": "Note", "description": "Hello"}

    for owners in ({}, {"contact_id": contact["id"], "deal_id": deal["id"]}):
        problem = error(client.post("/api/activities", json=activity | owners), 422)
        assert problem["message"] == "Log an activity on one contact or one deal."


@pytest.mark.parametrize("owner", ["contact", "deal"])
def test_an_activity_on_a_missing_record_is_refused(client: TestClient, owner: str) -> None:
    activity = {"type": "Note", "description": "Hello", f"{owner}_id": 99}

    problem = error(client.post("/api/activities", json=activity), 422)

    message = f"That {owner} doesn't exist. It may have been deleted."
    assert problem["fields"] == {f"{owner}_id": message}


def test_a_type_and_a_description_are_required(client: TestClient) -> None:
    contact = add_contact(client)

    response = client.post(
        "/api/activities", json={"contact_id": contact["id"], "description": " "}
    )

    assert error(response, 422)["fields"] == {
        "type": "Type is required.",
        "description": "Description is required.",
    }


def test_an_activity_cannot_be_in_the_future(client: TestClient, clock: Clock) -> None:
    clock.set(datetime(2026, 6, 15, 12, tzinfo=UTC))
    activity = add_activity(
        client, contact_id=add_contact(client)["id"], occurred_at="2026-06-15T12:00:00Z"
    )
    later = "2026-06-15T12:00:01Z"
    new = {"type": "Note", "description": "Hello", "contact_id": activity["contact_id"]}

    for response in (
        client.post("/api/activities", json=new | {"occurred_at": later}),
        client.patch(f"/api/activities/{activity['id']}", json={"occurred_at": later}),
    ):
        assert error(response, 422)["fields"] == {
            "occurred_at": "An activity can't be in the future. Use a follow-up date instead."
        }


@pytest.mark.parametrize(
    ("moment", "message"),
    [
        ("2026-06-15T12:00:00", "When it happened must be a date and time."),
        ("yesterday", "When it happened must be a date and time."),
        (0, "When it happened must be a date and time."),
        ("0026-06-15T12:00:00Z", "Check the year: it has to be from 1900 to 2100."),
        ("0001-01-01T00:00:00+14:00", "Check the year: it has to be from 1900 to 2100."),
    ],
)
def test_a_time_needs_a_time_zone_and_has_to_make_sense(
    client: TestClient, moment: object, message: str
) -> None:
    new = {"type": "Note", "description": "Hello", "contact_id": add_contact(client)["id"]}

    response = client.post("/api/activities", json=new | {"occurred_at": moment})

    assert error(response, 422)["fields"] == {"occurred_at": message}


def test_an_impossible_follow_up_date_is_refused(client: TestClient) -> None:
    activity = add_activity(client, contact_id=add_contact(client)["id"])

    response = client.patch(
        f"/api/activities/{activity['id']}", json={"follow_up_date": "0026-06-20"}
    )

    assert error(response, 422)["fields"] == {
        "follow_up_date": "Check the year: it has to be from 1900 to 2100."
    }


def test_edit_an_activity(client: TestClient) -> None:
    activity = add_activity(client, contact_id=add_contact(client)["id"])

    edited = edit(
        client,
        f"/activities/{activity['id']}",
        type="Note",
        description="Changed",
        occurred_at="2026-06-01T08:00:00Z",
        follow_up_date="2026-06-15",
    )

    assert edited == activity | {
        "type": "Note",
        "description": "Changed",
        "occurred_at": "2026-06-01T08:00:00Z",
        "follow_up_date": "2026-06-15",
        "follow_up_status": "Today",
    }


def test_an_activity_cannot_be_moved_to_another_record(client: TestClient) -> None:
    activity = add_activity(client, contact_id=add_contact(client)["id"])

    response = client.patch(f"/api/activities/{activity['id']}", json={"deal_id": 1})

    assert error(response, 422)["fields"] == {"deal_id": "Deal can't be changed here."}


def test_delete_an_activity(client: TestClient) -> None:
    contact = add_contact(client)
    address = f"/activities/{add_activity(client, contact_id=contact['id'])['id']}"

    remove(client, address)

    assert get(client, f"/contacts/{contact['id']}/timeline") == []
    for response in (client.delete(f"/api{address}"), client.patch(f"/api{address}", json={})):
        message = "That activity doesn't exist. It may have been deleted."
        assert error(response, 404)["message"] == message


def test_a_timeline_is_newest_first(client: TestClient, clock: Clock) -> None:
    clock.set(datetime(2026, 6, 10, 12))
    deal = add_deal(client)
    clock.set(datetime(2026, 6, 15, 12))
    for day, description in ((12, "middle"), (14, "newest"), (1, "oldest")):
        add_activity(
            client,
            deal_id=deal["id"],
            description=description,
            occurred_at=local(2026, 6, day, 9),
        )
    edit(client, f"/deals/{deal['id']}", stage="Proposal")

    timeline = get(client, f"/deals/{deal['id']}/timeline")

    assert [entry["description"] or entry["kind"] for entry in timeline] == [
        "stage_changed",
        "newest",
        "middle",
        "deal_added",
        "oldest",
    ]


def test_entries_at_the_same_moment_are_newest_first(client: TestClient) -> None:
    contact = add_contact(client)
    for description in ("first", "second", "third"):
        add_activity(client, contact_id=contact["id"], description=description)

    assert descriptions(client, f"/contacts/{contact['id']}") == ["third", "second", "first"]


def test_a_contact_timeline_includes_their_deals(client: TestClient) -> None:
    contact = add_contact(client)
    other = add_contact(client, name="Alex Kim")
    deal = add_deal(client, contact_id=contact["id"])
    add_activity(client, deal_id=deal["id"], description="on the deal")
    add_activity(client, contact_id=contact["id"], description="on the contact")

    timeline = get(client, f"/contacts/{contact['id']}/timeline")

    assert {(entry["description"], entry["deal_name"]) for entry in timeline} == {
        ("on the contact", None),
        ("on the deal", "Yearly plan"),
        (None, "Yearly plan"),
    }
    assert get(client, f"/contacts/{other['id']}/timeline") == []


def test_changing_the_main_contact_moves_the_deals_entries(client: TestClient) -> None:
    old, new = add_contact(client), add_contact(client, name="Alex Kim")
    deal = add_deal(client, contact_id=old["id"])
    add_activity(client, deal_id=deal["id"], description="on the deal")
    add_activity(client, contact_id=old["id"], description="on the contact")

    edit(client, f"/deals/{deal['id']}", contact_id=new["id"])

    assert descriptions(client, f"/contacts/{old['id']}") == ["on the contact"]
    assert set(descriptions(client, f"/contacts/{new['id']}")) == {"on the deal", None}


@pytest.mark.parametrize(
    ("now", "statuses"),
    [
        (datetime(2026, 6, 14, 23, 59, 59), ["Today", "Upcoming", "Upcoming"]),
        (datetime(2026, 6, 15, 0, 0), ["Overdue", "Today", "Upcoming"]),
        (datetime(2026, 6, 15, 23, 59, 59), ["Overdue", "Today", "Upcoming"]),
        (datetime(2026, 6, 16, 0, 0), ["Overdue", "Overdue", "Today"]),
    ],
)
def test_follow_ups_are_overdue_today_or_upcoming(
    client: TestClient, clock: Clock, now: datetime, statuses: list[str]
) -> None:
    contact = add_contact(client)
    clock.set(now - timedelta(days=1))
    for date in ("2026-06-14", "2026-06-15", "2026-06-16"):
        add_activity(client, contact_id=contact["id"], follow_up_date=date)
    clock.set(now)

    timeline = get(client, f"/contacts/{contact['id']}/timeline")

    assert [entry["follow_up_status"] for entry in reversed(timeline)] == statuses


def test_a_follow_up_can_be_done_and_not_done_again(client: TestClient) -> None:
    contact = add_contact(client)
    activity = add_activity(client, contact_id=contact["id"], follow_up_date="2026-06-10")
    address = f"/activities/{activity['id']}"

    done = edit(client, address, done=True)
    assert (done["done"], done["follow_up_status"]) == (True, None)
    assert get(client, f"/contacts/{contact['id']}/timeline") == [done]

    assert edit(client, address, done=False) == activity


def test_only_a_follow_up_can_be_done(client: TestClient) -> None:
    contact = add_contact(client)
    plain = add_activity(client, contact_id=contact["id"])
    follow_up = add_activity(client, contact_id=contact["id"], follow_up_date="2026-06-10")
    message = "Add a follow-up date before marking this done."

    response = client.patch(f"/api/activities/{plain['id']}", json={"done": True})
    assert error(response, 422)["fields"] == {"done": message}

    edit(client, f"/activities/{follow_up['id']}", done=True)
    cleared = edit(client, f"/activities/{follow_up['id']}", follow_up_date=None)
    assert cleared["done"] is False


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_follow_up_stays_after_its_deal_is_closed(client: TestClient, stage: str) -> None:
    deal = add_deal(client)
    activity = add_activity(client, deal_id=deal["id"], follow_up_date="2026-06-10")

    edit(client, f"/deals/{deal['id']}", stage=stage)

    timeline = get(client, f"/deals/{deal['id']}/timeline")
    assert [entry for entry in timeline if entry["kind"] == "activity"] == [activity]


def test_entries_the_app_adds_cannot_be_edited_or_deleted(client: TestClient) -> None:
    deal = add_deal(client)
    added = get(client, f"/deals/{deal['id']}/timeline")

    # An activity can have the same number as an entry the app added, so there must be none here.
    address = f"/api/activities/{added[0]['id']}"
    error(client.patch(address, json={"description": "Changed"}), 404)
    error(client.delete(address), 404)
    error(client.delete(f"/api/events/{added[0]['id']}"), 404)

    assert get(client, f"/deals/{deal['id']}/timeline") == added


def test_an_activity_can_be_logged_as_done(client: TestClient) -> None:
    contact = add_contact(client)
    new = {"type": "Call", "description": "Hello", "contact_id": contact["id"]}

    added = data(
        client.post("/api/activities", json=new | {"follow_up_date": "2026-06-14", "done": True})
    )

    assert added["done"] is True
