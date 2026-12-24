"""Short ways for the tests to use the app's API."""

from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response

Record = dict[str, Any]


def data(response: Response) -> Any:
    """The data in a successful response."""
    body = response.json()
    assert response.is_success, body
    assert body["success"] is True
    assert body["error"] is None
    return body["data"]


def error(response: Response, status: int) -> Record:
    """The error in a response that failed with this status."""
    body = response.json()
    assert response.status_code == status, body
    assert body["success"] is False
    assert body["data"] is None
    return body["error"]


def get(client: TestClient, address: str) -> Any:
    return data(client.get(f"/api{address}"))


def edit(client: TestClient, address: str, **changes: object) -> Record:
    return data(client.patch(f"/api{address}", json=changes))


def remove(client: TestClient, address: str) -> None:
    assert data(client.delete(f"/api{address}")) is None


def add_organization(client: TestClient, **fields: object) -> Record:
    return data(client.post("/api/organizations", json={"name": "Northwind Traders"} | fields))


def add_contact(client: TestClient, **fields: object) -> Record:
    return data(client.post("/api/contacts", json={"name": "Sam Rivera"} | fields))


def add_deal(client: TestClient, **fields: object) -> Record:
    return data(client.post("/api/deals", json={"name": "Yearly plan", "value": 12_500} | fields))


def add_activity(client: TestClient, **fields: object) -> Record:
    activity = {"type": "Call", "description": "Said hello"} | fields
    return data(client.post("/api/activities", json=activity))
