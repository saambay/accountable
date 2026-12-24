import os
import tempfile
import time
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.database import close_database, database_path
from app.main import app
from app.sample_data import clear_all

PROJECT = Path(__file__).resolve().parents[2]


def pytest_configure(config: pytest.Config) -> None:
    """Keeps the tests away from the app's own data."""
    if "ACCOUNTABLE_DB" not in os.environ:
        folder = tempfile.TemporaryDirectory(prefix="accountable-test-")
        config.add_cleanup(folder.cleanup)
        os.environ["ACCOUNTABLE_DB"] = str(Path(folder.name) / "accountable.db")

    # This asks the app which file it will use, so it holds however the app decides.
    database = database_path()
    is_temporary = database.is_relative_to(Path(tempfile.gettempdir()).resolve())
    if not is_temporary or database.is_relative_to(PROJECT):
        pytest.exit("The tests won't start: ACCOUNTABLE_DB isn't a temporary file.", returncode=4)


@pytest.fixture
def temporary_database(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[Path]:
    """A new, empty database file for one test."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "accountable.db"))
    yield database_path()
    close_database()


@pytest.fixture
def new_york(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """This computer's time zone, behind UTC, so its evenings are already tomorrow in UTC."""
    if not hasattr(time, "tzset"):
        pytest.skip("Windows can't change the time zone of one program")
    monkeypatch.setenv("TZ", "America/New_York")
    time.tzset()
    yield
    monkeypatch.undo()
    time.tzset()


class Clock:
    """The app's clock, stopped at a time the test chooses."""

    def __init__(self, monkeypatch: pytest.MonkeyPatch) -> None:
        self._monkeypatch = monkeypatch

    def set(self, moment: datetime) -> None:
        """A moment without a time zone is in the computer's own."""
        self._monkeypatch.setattr("app.clock.now", lambda: moment.astimezone(UTC))


@pytest.fixture
def clock(monkeypatch: pytest.MonkeyPatch) -> Clock:
    clock = Clock(monkeypatch)
    clock.set(datetime(2026, 6, 15, 12))
    return clock


@pytest.fixture
def client(temporary_database: Path, clock: Clock) -> Iterator[TestClient]:
    """The app after its data was cleared, at midday on 15 June 2026."""
    clear_all()
    with TestClient(app, base_url="http://127.0.0.1:8000") as client:
        yield client
