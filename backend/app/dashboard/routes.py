from fastapi import APIRouter

from app.dashboard import rules
from app.database import reading
from app.responses import success

router = APIRouter(prefix="/api")


@router.get("/dashboard")
def get_dashboard() -> dict[str, object]:
    with reading() as connection:
        return success(rules.get_dashboard(connection))
