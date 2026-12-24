from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.activities.routes import router as activities
from app.contacts.routes import router as contacts
from app.database import create_tables
from app.deals.routes import router as deals
from app.organizations.routes import router as organizations
from app.responses import handle_errors, success


@asynccontextmanager
async def prepare(_app: FastAPI) -> AsyncIterator[None]:
    create_tables()
    yield


app = FastAPI(title="Accountable", lifespan=prepare)
handle_errors(app)
for router in (organizations, contacts, deals, activities):
    app.include_router(router)


@app.get("/api/health")
def health() -> dict[str, object]:
    return success({"status": "ok"})
