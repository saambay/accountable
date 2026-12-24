import time
from collections.abc import Iterator
from datetime import UTC, date, datetime

import pytest

from app import clock


@pytest.fixture
def new_york(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    if not hasattr(time, "tzset"):
        pytest.skip("Windows can't change the time zone of one program")
    monkeypatch.setenv("TZ", "America/New_York")
    time.tzset()
    yield
    monkeypatch.undo()
    time.tzset()


@pytest.mark.parametrize(
    ("now", "today"),
    [
        (datetime(2026, 6, 16, 3, 59, tzinfo=UTC), date(2026, 6, 15)),
        (datetime(2026, 6, 16, 4, 0, tzinfo=UTC), date(2026, 6, 16)),
    ],
)
def test_today_changes_at_midnight_on_this_computer(
    new_york: None, monkeypatch: pytest.MonkeyPatch, now: datetime, today: date
) -> None:
    monkeypatch.setattr(clock, "now", lambda: now)

    assert clock.today() == today


def test_now_is_in_utc() -> None:
    assert clock.now().tzinfo is UTC
