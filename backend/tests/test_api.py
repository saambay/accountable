import pytest
from fastapi.testclient import TestClient

from api import add_organization, error, get
from app.main import app

ADDRESSES = ["/organizations", "/contacts", "/deals"]


def test_health_answers_in_the_agreed_shape(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"success": True, "data": {"status": "ok"}, "error": None}


def test_a_new_app_has_no_records(client: TestClient) -> None:
    for address in ADDRESSES:
        assert get(client, address) == []


def test_records_are_still_there_after_a_restart(client: TestClient) -> None:
    added = add_organization(client)

    with TestClient(app, base_url="http://127.0.0.1:8000") as restarted:
        assert get(restarted, "/organizations") == [added]


@pytest.mark.parametrize("address", ADDRESSES)
@pytest.mark.parametrize("record", ["99", "0", "-1", "abc", "9" * 30])
def test_a_missing_record_is_not_found(client: TestClient, address: str, record: str) -> None:
    url = f"/api{address}/{record}"

    for response in (client.get(url), client.patch(url, json={"name": "New"}), client.delete(url)):
        problem = error(response, 404)
        assert problem["message"].endswith("It may have been deleted.")
        assert problem["fields"] == {}


def test_an_unknown_address_has_the_agreed_shape(client: TestClient) -> None:
    problem = error(client.get("/api/nothing-here"), 404)

    assert problem == {"message": "There's nothing at this address.", "fields": {}}


def test_the_wrong_method_has_the_agreed_shape(client: TestClient) -> None:
    problem = error(client.delete("/api/deals"), 405)

    assert problem == {"message": "That can't be done here.", "fields": {}}


@pytest.mark.parametrize("body", ["{not json", "[]", "null", '"text"', ""])
def test_a_body_that_is_not_a_record_is_refused(client: TestClient, body: str) -> None:
    response = client.post("/api/deals", content=body, headers={"Content-Type": "application/json"})

    assert error(response, 422) == {
        "message": "The details sent weren't in a form Accountable understands.",
        "fields": {},
    }


def test_each_wrong_field_has_its_own_plain_message(client: TestClient) -> None:
    response = client.post(
        "/api/deals",
        json={"value": 1.5, "stage": "Paused", "close_date": "soon", "probability": 101, "size": 1},
    )

    problem = error(response, 422)
    assert problem["fields"] == {
        "name": "Name is required.",
        "value": "Value must be a whole number.",
        "stage": "Stage must be 'New', 'Qualified', 'Proposal', 'Negotiation', 'Won' or 'Lost'.",
        "close_date": "Close date must be a date.",
        "probability": "Probability can't be more than 100.",
        "size": "Size can't be changed here.",
    }
    assert problem["message"] == " ".join(problem["fields"].values())


def test_a_field_of_the_wrong_kind_is_refused(client: TestClient) -> None:
    problem = error(client.post("/api/deals", json={"name": ["a list"], "value": 1}), 422)

    assert problem["fields"] == {"name": "Name isn't right."}


def test_an_unexpected_error_hides_the_technical_details(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(*_: object) -> None:
        raise RuntimeError("no such column: secret")

    monkeypatch.setattr("app.deals.rules.list_deals", fail)
    # As a browser would see it: without this, the test client raises the error itself.
    outside = TestClient(app, base_url="http://127.0.0.1:8000", raise_server_exceptions=False)

    problem = error(outside.get("/api/deals"), 500)

    assert problem == {"message": "Something went wrong. Please try again.", "fields": {}}
