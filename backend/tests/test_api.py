from fastapi.testclient import TestClient

from app.main import app


def test_health_answers_in_the_agreed_shape() -> None:
    response = TestClient(app).get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"success": True, "data": {"status": "ok"}, "error": None}
