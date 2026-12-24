from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from api import add_contact, add_deal, add_organization, edit, error, get
from conftest import Clock


def test_add_and_read_an_organization(client: TestClient) -> None:
    added = add_organization(
        client,
        name="  Northwind Traders ",
        website="https://northwind.example.com/about",
        industry="Food",
        notes="Met at the fair.\nLikes tea.",
    )

    assert added == {
        "id": added["id"],
        "name": "Northwind Traders",
        "website": "https://northwind.example.com/about",
        "industry": "Food",
        "notes": "Met at the fair.\nLikes tea.",
        "contact_count": 0,
        "deal_count": 0,
        "open_deal_count": 0,
        "open_value": 0,
        "created_at": added["created_at"],
        "updated_at": added["created_at"],
    }
    assert get(client, "/organizations") == [added]
    assert get(client, f"/organizations/{added['id']}") == added | {"contacts": [], "deals": []}


def test_only_the_name_is_required(client: TestClient) -> None:
    added = add_organization(client, website=" ", industry="", notes=None)

    assert (added["website"], added["industry"], added["notes"]) == (None, None, None)


def test_names_do_not_have_to_be_unique(client: TestClient) -> None:
    add_organization(client)
    add_organization(client)

    assert len(get(client, "/organizations")) == 2


def test_edit_changes_only_what_was_sent(client: TestClient, clock: Clock) -> None:
    added = add_organization(client, industry="Food", notes="Keep me")
    clock.set(datetime(2026, 6, 16, 9))

    edited = edit(client, f"/organizations/{added['id']}", name="Northwind", industry=None)

    assert edited["updated_at"] > added["updated_at"]
    assert edited == added | {
        "name": "Northwind",
        "industry": None,
        "updated_at": edited["updated_at"],
    }
    assert get(client, "/organizations") == [edited]


@pytest.mark.parametrize("name", [None, "", "   "])
def test_the_name_cannot_be_emptied(client: TestClient, name: str | None) -> None:
    address = f"/api/organizations/{add_organization(client)['id']}"

    for response in (
        client.post("/api/organizations", json={"name": name}),
        client.patch(address, json={"name": name}),
    ):
        assert error(response, 422)["fields"] == {"name": "Name is required."}


def test_text_has_a_limit(client: TestClient) -> None:
    add_organization(client, name="n" * 200, notes="n" * 10_000)

    response = client.post(
        "/api/organizations", json={"name": "n" * 201, "notes": "n" * 10_001, "industry": "n" * 201}
    )

    assert error(response, 422)["fields"] == {
        "name": "Name can be up to 200 characters.",
        "notes": "Notes can be up to 10,000 characters.",
        "industry": "Industry can be up to 200 characters.",
    }


@pytest.mark.parametrize("field", ["name", "notes", "website"])
def test_text_that_cannot_be_saved_is_refused(client: TestClient, field: str) -> None:
    response = client.patch(
        f"/api/organizations/{add_organization(client)['id']}",
        content=f'{{"{field}": "half-an-emoji-\\ud83d.com"}}',
        headers={"Content-Type": "application/json"},
    )

    assert error(response, 422)["fields"] == {
        field: f"{field.capitalize()} has a character that can't be saved. Type it again."
    }


@pytest.mark.parametrize(
    ("typed", "saved"),
    [
        ("acme.com", "https://acme.com"),
        (" www.acme.com/shop?page=1 ", "https://www.acme.com/shop?page=1"),
        ("acme.com:8080", "https://acme.com:8080"),
        ("http://acme.com", "http://acme.com"),
        ("HTTPS://acme.com", "HTTPS://acme.com"),
    ],
)
def test_websites_are_completed(client: TestClient, typed: str, saved: str) -> None:
    assert add_organization(client, website=typed)["website"] == saved


@pytest.mark.parametrize(
    "website",
    [
        "javascript:alert(1)",
        "JavaScript://acme.com/%0aalert(1)",
        "data:text/html,hello",
        "ftp://acme.com",
        "mailto:sam@example.com",
        "file:///etc/hosts",
        "acme",
        "two words.com",
        "java\nscript.com",
        "https://",
        "//acme.com",
        "acme.com:99999",
    ],
)
def test_other_kinds_of_address_are_refused(client: TestClient, website: str) -> None:
    response = client.post("/api/organizations", json={"name": "Acme", "website": website})

    assert error(response, 422)["fields"] == {"website": "Enter a web address, such as acme.com."}


def test_an_organization_shows_its_contacts_and_deals(client: TestClient) -> None:
    organization = add_organization(client)
    link = {"organization_id": organization["id"]}
    contact = add_contact(client, **link)
    open_deals = [add_deal(client, value=value, **link) for value in (100, 250)]
    won = add_deal(client, value=1_000, stage="Won", **link)
    add_contact(client, name="Someone else")
    add_deal(client, name="Another deal")

    listed = get(client, "/organizations")[0]
    page = get(client, f"/organizations/{organization['id']}")

    assert listed["contact_count"] == 1
    assert listed["deal_count"] == 3
    assert listed["open_deal_count"] == 2
    assert listed["open_value"] == 350
    assert [linked["id"] for linked in page["contacts"]] == [contact["id"]]
    assert {deal["id"] for deal in page["deals"]} == {deal["id"] for deal in [*open_deals, won]}
