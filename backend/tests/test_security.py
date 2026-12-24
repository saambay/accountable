"""There's no sign-in, so nothing outside this computer may reach the data."""

import pytest
from fastapi.testclient import TestClient

from api import add_deal, error, get

NEW = {"name": "Yearly plan", "value": 1}


@pytest.mark.parametrize("host", ["127.0.0.1:8000", "localhost:5173", "localhost", "LOCALHOST"])
def test_this_computer_is_accepted(client: TestClient, host: str) -> None:
    assert client.get("/api/health", headers={"Host": host}).status_code == 200


@pytest.mark.parametrize(
    "host",
    ["evil.example.com", "192.168.1.20:8000", "localhost.evil.example.com", "", "[", "a@localhost"],
)
def test_other_host_names_are_refused(client: TestClient, host: str) -> None:
    problem = error(client.get("/api/deals", headers={"Host": host}), 400)

    assert problem == {
        "message": "Accountable only answers on this computer, at localhost.",
        "fields": {},
    }


@pytest.mark.parametrize("origin", ["http://localhost:5173", "http://127.0.0.1:5173"])
def test_the_apps_own_pages_are_accepted(client: TestClient, origin: str) -> None:
    assert client.post("/api/deals", json=NEW, headers={"Origin": origin}).status_code == 201


@pytest.mark.parametrize(
    "origin", ["https://evil.example.com", "http://localhost.evil.com", "null"]
)
@pytest.mark.parametrize("method", ["GET", "POST", "PATCH", "DELETE", "OPTIONS"])
def test_other_websites_are_refused(client: TestClient, origin: str, method: str) -> None:
    deal = add_deal(client)
    address = "/api/deals" if method == "POST" else f"/api/deals/{deal['id']}"
    headers = {
        "Origin": origin,
        "Content-Type": "application/json",
        "Access-Control-Request-Method": "DELETE",
    }

    response = client.request(method, address, headers=headers, content=b'{"value": 1}')

    assert error(response, 403)["message"] == "Other websites can't use Accountable."
    assert "access-control-allow-origin" not in response.headers
    assert get(client, "/deals") == [deal]


@pytest.mark.parametrize(
    "content_type",
    [
        None,
        "text/plain",
        "application/x-www-form-urlencoded",
        "multipart/form-data; boundary=x",
        "text/plain; application/json",
        "application/jsonp",
    ],
)
@pytest.mark.parametrize("method", ["POST", "PATCH"])
def test_anything_but_json_is_refused(
    client: TestClient, content_type: str | None, method: str
) -> None:
    deal = add_deal(client)
    address = "/api/deals" if method == "POST" else f"/api/deals/{deal['id']}"
    headers = {"Content-Type": content_type} if content_type else {}

    response = client.request(
        method, address, headers=headers, content=b'{"name": "x", "value": 1}'
    )

    assert error(response, 415) == {"message": "Accountable only accepts JSON.", "fields": {}}
    assert get(client, "/deals") == [deal]


def test_json_with_a_character_set_is_accepted(client: TestClient) -> None:
    response = client.post(
        "/api/deals",
        content=b'{"name": "x", "value": 1}',
        headers={"Content-Type": "Application/JSON; charset=utf-8"},
    )

    assert response.status_code == 201
