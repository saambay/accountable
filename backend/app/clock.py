"""The only place that reads the computer's clock, so the tests can set the date."""

from datetime import UTC, date, datetime


def now() -> datetime:
    return datetime.now(UTC)


def today() -> date:
    """Today's date where this computer is."""
    return now().astimezone().date()
