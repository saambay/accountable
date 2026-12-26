"""The kinds of value that people type, and the checks they share."""

import re
from datetime import UTC, date, datetime
from typing import Annotated
from urllib.parse import urlsplit

from pydantic import (
    AfterValidator,
    AwareDatetime,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    HttpUrl,
    TypeAdapter,
    validate_email,
)
from pydantic_core import PydanticCustomError

SHORT_TEXT = 200
LONG_TEXT = 10_000
WEBSITE = 2_000
FIRST_YEAR, LAST_YEAR = 1900, 2100
LARGEST_ID = 2**63 - 1  # The largest whole number that SQLite can hold.


class Input(BaseModel, frozen=True):
    """What the app accepts. An unknown field is refused, so a misspelt one can't be lost."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


def _iso_text(value: object) -> object:
    """Without this, a number is taken for a count of seconds since 1970."""
    if not isinstance(value, str) or not re.match(r"\d{4}-\d{2}-\d{2}", value):
        raise PydanticCustomError("date_type", "Not a date")
    return value


def _check_year(day: date) -> None:
    """A date box turns a year typed as 26 into 0026."""
    if not FIRST_YEAR <= day.year <= LAST_YEAR:
        raise ValueError(f"Check the year: it has to be from {FIRST_YEAR} to {LAST_YEAR}.")


def _day(day: date) -> date:
    _check_year(day)
    return day


def _moment(moment: datetime) -> datetime:
    _check_year(moment)
    return moment.astimezone(UTC)


def _blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


def _website(text: str) -> str:
    website = text if re.match(r"https?://", text, re.IGNORECASE) else f"https://{text}"
    if not _is_website(website):
        raise ValueError("Enter a web address, such as acme.com.")
    return website


def _is_website(address: str) -> bool:
    try:
        TypeAdapter(HttpUrl).validate_python(address)
        parts = urlsplit(address)
    except ValueError:
        return False
    # Without these, "two words", "acme" and "mailto:sam@example.com" would all pass.
    return (
        not re.search(r"\s", address) and "." in (parts.hostname or "") and "@" not in parts.netloc
    )


def _email(text: str) -> str:
    try:
        return validate_email(text)[1]
    except PydanticCustomError:
        raise ValueError("Enter an email address, such as sam@example.com.") from None


ShortText = Annotated[str, Field(min_length=1, max_length=SHORT_TEXT)]
LongText = Annotated[str, Field(min_length=1, max_length=LONG_TEXT)]
WebsiteText = Annotated[str, Field(max_length=WEBSITE), AfterValidator(_website)]
EmailText = Annotated[str, Field(max_length=SHORT_TEXT), AfterValidator(_email)]

# In these, a box left blank means there's nothing to save.
OptionalShortText = Annotated[ShortText | None, BeforeValidator(_blank_to_none)]
OptionalLongText = Annotated[LongText | None, BeforeValidator(_blank_to_none)]
Website = Annotated[WebsiteText | None, BeforeValidator(_blank_to_none)]
Email = Annotated[EmailText | None, BeforeValidator(_blank_to_none)]

Day = Annotated[date, BeforeValidator(_iso_text), AfterValidator(_day)]
Moment = Annotated[AwareDatetime, BeforeValidator(_iso_text), AfterValidator(_moment)]
WholeNumber = Annotated[int, Field(strict=True)]
RecordId = Annotated[int, Field(ge=1, le=LARGEST_ID)]  # In a web address
LinkId = Annotated[int, Field(strict=True, ge=1, le=LARGEST_ID)]  # In what's sent
