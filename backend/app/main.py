from collections.abc import AsyncGenerator, Awaitable, Callable
from contextlib import asynccontextmanager
from urllib.parse import urlsplit

from fastapi import FastAPI, Request, Response

from app.activities.routes import router as activities
from app.contacts.routes import router as contacts
from app.dashboard.routes import router as dashboard
from app.deals.routes import router as deals
from app.organizations.routes import router as organizations
from app.responses import failure, handle_errors, success
from app.sample_data import load_on_first_start

THIS_COMPUTER = ("localhost", "127.0.0.1")
SENDS_DATA = ("POST", "PUT", "PATCH")


@asynccontextmanager
async def prepare(_app: FastAPI) -> AsyncGenerator[None]:
    load_on_first_start()
    yield


app = FastAPI(title="Accountable", lifespan=prepare)
handle_errors(app)
for router in (organizations, contacts, deals, activities, dashboard):
    app.include_router(router)


@app.middleware("http")
async def only_this_computer(
    request: Request, answer: Callable[[Request], Awaitable[Response]]
) -> Response:
    """There's no sign-in, so this keeps other computers and other websites away from the data."""
    host = request.headers.get("host", "")
    origin = request.headers.get("origin")
    content_type = request.headers.get("content-type", "").split(";")[0].strip().lower()

    if not _is_this_computer(f"//{host}"):
        return failure(400, "Accountable only answers on this computer, at localhost.")
    if origin is not None and not _is_this_computer(origin):
        return failure(403, "Other websites can't use Accountable.")
    if request.method in SENDS_DATA and content_type != "application/json":
        return failure(415, "Accountable only accepts JSON.")
    return await answer(request)


@app.get("/api/health")
def health() -> dict[str, object]:
    return success({"status": "ok"})


def _is_this_computer(address: str) -> bool:
    try:
        parts = urlsplit(address)
    except ValueError:
        return False
    return parts.hostname in THIS_COMPUTER and "@" not in parts.netloc
