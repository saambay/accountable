import pytest
from fastapi.testclient import TestClient

from api import add_contact, add_deal, add_organization, edit, error, get


def test_add_and_read_a_contact(client: TestClient) -> None:
    organization = add_organization(client)

    added = add_contact(
        client,
        name="Sam Rivera",
        email="sam@example.com",
        phone="+1 555 0100",
        job_title="Buyer",
        organization_id=organization["id"],
        status="Qualified",
    )

    assert added == {
        "id": added["id"],
        "name": "Sam Rivera",
        "email": "sam@example.com",
        "phone": "+1 555 0100",
        "job_title": "Buyer",
        "organization_id": organization["id"],
        "organization_name": "Northwind Traders",
        "status": "Qualified",
        "deal_count": 0,
        "activity_count": 0,
        "status_change_count": 0,
        "created_at": added["created_at"],
        "updated_at": added["created_at"],
    }
    assert get(client, "/contacts") == [added]
    assert get(client, f"/contacts/{added['id']}") == added | {"deals": []}


def test_a_contact_starts_as_a_lead(client: TestClient) -> None:
    added = add_contact(client, email="", phone=" ", job_title=None)

    assert added["status"] == "Lead"
    assert (added["email"], added["phone"], added["job_title"]) == (None, None, None)
    assert (added["organization_id"], added["organization_name"]) == (None, None)


def test_a_contact_shows_the_deals_where_they_are_the_main_contact(client: TestClient) -> None:
    contact = add_contact(client)
    deal = add_deal(client, contact_id=contact["id"])
    add_deal(client, name="Another deal")

    page = get(client, f"/contacts/{contact['id']}")

    assert page["deal_count"] == 1
    assert [linked["id"] for linked in page["deals"]] == [deal["id"]]


@pytest.mark.parametrize("email", ["sam", "sam@", "@example.com", "sam@example", "a b@example.com"])
def test_bad_emails_are_refused(client: TestClient, email: str) -> None:
    address = f"/api/contacts/{add_contact(client)['id']}"

    for response in (
        client.post("/api/contacts", json={"name": "Sam", "email": email}),
        client.patch(address, json={"email": email}),
    ):
        assert error(response, 422)["fields"] == {
            "email": "Enter an email address, such as sam@example.com."
        }


@pytest.mark.parametrize(
    ("field", "message"),
    [
        ("name", "Name is required."),
        ("status", "Status is required."),
    ],
)
def test_required_fields_cannot_be_emptied(client: TestClient, field: str, message: str) -> None:
    contact = add_contact(client)

    response = client.patch(f"/api/contacts/{contact['id']}", json={field: None})

    assert error(response, 422)["fields"] == {field: message}


def test_the_organization_can_be_changed_and_cleared(client: TestClient) -> None:
    first = add_organization(client)
    second = add_organization(client, name="Contoso")
    contact = add_contact(client, organization_id=first["id"])
    address = f"/contacts/{contact['id']}"

    assert edit(client, address, organization_id=second["id"])["organization_name"] == "Contoso"
    cleared = edit(client, address, organization_id=None)
    assert (cleared["organization_id"], cleared["organization_name"]) == (None, None)


@pytest.mark.parametrize("organization_id", [99, 0, 10**30])
def test_a_link_to_a_missing_organization_is_refused(
    client: TestClient, organization_id: int
) -> None:
    contact = add_contact(client)

    for response in (
        client.post("/api/contacts", json={"name": "Sam", "organization_id": organization_id}),
        client.patch(f"/api/contacts/{contact['id']}", json={"organization_id": organization_id}),
    ):
        assert error(response, 422)["fields"] == {
            "organization_id": "That organization doesn't exist. It may have been deleted."
        }
    assert len(get(client, "/contacts")) == 1
