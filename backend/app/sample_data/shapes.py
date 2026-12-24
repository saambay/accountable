"""How the sample data is written down. Days are counted back, so it's always up to date."""

from dataclasses import dataclass

from app.stages import Stage
from app.tables import ActivityType


@dataclass(frozen=True)
class Log:
    """Something that happened, this many days before its deal closed, or before today."""

    days: int
    type: ActivityType
    text: str
    due: int | None = None  # A follow-up still to do, this many days from today
    done_after: int | None = None  # A follow-up that was done, this many days later


@dataclass(frozen=True)
class Company:
    name: str
    industry: str
    phone: str  # The start of its phone numbers
    notes: str | None = None


@dataclass(frozen=True)
class Person:
    name: str
    job_title: str
    company: str | None = None
    has_phone: bool = True
    log: tuple[Log, ...] = ()


@dataclass(frozen=True)
class Closed:
    """When a deal was won or lost: the day of a month, this many months ago."""

    months_back: int
    day: int


@dataclass(frozen=True)
class SampleDeal:
    name: str
    contact: str
    value: int
    stage: Stage
    # When it reached New, Qualified and so on, in days before it closed, or before today
    reached: tuple[int, ...]
    closes: int | Closed  # Days from today if it's open
    log: tuple[Log, ...] = ()
    probability: int | None = None  # If it isn't the stage's usual one
