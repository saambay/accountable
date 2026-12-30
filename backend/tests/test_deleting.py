import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from api import add_activity, add_contact, add_deal, add_organization, edit, error, get, remove
from app.database import reading
from app.tables import activities, events


def test_deleting_an_organization_keeps_its_contacts_and_deals(client: TestClient) -> None:
    organization = add_organization(client)
    link = {"organization_id": organization["id"]}
    contact = add_contact(client, **link)
    deal = add_deal(client, contact_id=contact["id"], **link)

    remove(client, f"/organizations/{organization['id']}")

    unlinked = {"organization_id": None, "organization_name": None}
    assert get(client, "/organizations") == []
    assert get(client, "/contacts") == [contact | {"deal_count": 1} | unlinked]
    assert get(client, "/deals") == [deal | unlinked]


def test_deleting_a_contact_keeps_their_deals_with_their_timelines(client: TestClient) -> None:
    organization = add_organization(client)
    contact = add_contact(client, organization_id=organization["id"])
    deal = add_deal(client, contact_id=contact["id"], value=40_000)
    add_activity(client, deal_id=deal["id"])
    won = edit(client, f"/deals/{deal['id']}", stage="Won")
    timeline = get(client, f"/deals/{deal['id']}/timeline")

    remove(client, f"/contacts/{contact['id']}")

    assert get(client, "/contacts") == []
    assert get(client, "/deals") == [won | {"contact_id": None, "contact_name": None}]
    assert get(client, f"/deals/{deal['id']}/timeline") == timeline
    assert len(get(client, "/organizations")) == 1


def test_deleting_a_contact_takes_their_own_activities_and_status_changes(
    client: TestClient,
) -> None:
    contact = add_contact(client)
    activity = add_activity(client, contact_id=contact["id"])
    edit(client, f"/contacts/{contact['id']}", status="Customer")

    remove(client, f"/contacts/{contact['id']}")

    error(client.get(f"/api/contacts/{contact['id']}/timeline"), 404)
    error(client.delete(f"/api/activities/{activity['id']}"), 404)
    assert rows_left() == {"activities": 0, "events": 0}


def test_deleting_a_deal_takes_its_timeline_and_keeps_its_links(client: TestClient) -> None:
    organization = add_organization(client)
    contact = add_contact(client, organization_id=organization["id"])
    deal = add_deal(client, organization_id=organization["id"], contact_id=contact["id"])
    add_activity(client, deal_id=deal["id"])
    edit(client, f"/deals/{deal['id']}", stage="Proposal")

    remove(client, f"/deals/{deal['id']}")

    assert get(client, "/deals") == []
    assert get(client, "/contacts") == [contact]
    assert get(client, f"/contacts/{contact['id']}/timeline") == []
    assert [linked["id"] for linked in get(client, "/organizations")] == [organization["id"]]
    assert rows_left() == {"activities": 0, "events": 0}


def test_the_counts_for_the_delete_messages(client: TestClient) -> None:
    organization = add_organization(client)
    link = {"organization_id": organization["id"]}
    contact = add_contact(client, **link)
    for name in ("Second", "Third"):
        add_contact(client, name=name, **link)
    deal = add_deal(client, contact_id=contact["id"], **link)
    add_deal(client, contact_id=contact["id"], stage="Lost", **link)
    for _ in range(3):
        add_activity(client, deal_id=deal["id"])
    for _ in range(2):
        add_activity(client, contact_id=contact["id"])
    edit(client, f"/deals/{deal['id']}", stage="Proposal")
    edit(client, f"/deals/{deal['id']}", stage="Won")

    organization = get(client, f"/organizations/{organization['id']}")
    contact = get(client, f"/contacts/{contact['id']}")
    deal = get(client, f"/deals/{deal['id']}")

    assert (organization["contact_count"], organization["deal_count"]) == (3, 2)
    assert contact["deal_count"] == 2
    assert (contact["activity_count"], contact["status_change_count"]) == (2, 1)
    assert (deal["activity_count"], deal["stage_change_count"]) == (3, 2)


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
def test_deleting_twice_says_it_is_gone(client: TestClient, kind: str) -> None:
    add = {"organizations": add_organization, "contacts": add_contact, "deals": add_deal}[kind]
    address = f"/{kind}/{add(client)['id']}"

    remove(client, address)

    message = f"That {kind.removesuffix('s')} doesn't exist. It may have been deleted."
    assert error(client.delete(f"/api{address}"), 404)["message"] == message


def rows_left() -> dict[str, int]:
    """Looks in the database itself, as the app can't show an entry that lost its owner."""
    with reading() as connection:
        return {
            table.name: connection.execute(select(func.count()).select_from(table)).scalar_one()
            for table in (activities, events)
        }
