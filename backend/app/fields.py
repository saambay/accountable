"""The kinds of value that people type, and the checks they share."""

import re
from typing import Annotated
from urllib.parse import urlsplit

from pydantic import (
    AfterValidator,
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
LARGEST_ID = 2**63 - 1  # The largest whole number that SQLite can hold.


class Input(BaseModel):
    """What the app accepts. An unknown field is refused, so a misspelt one can't be lost."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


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

WholeNumber = Annotated[int, Field(strict=True)]
RecordId = Annotated[int, Field(ge=1, le=LARGEST_ID)]  # In a web address
LinkId = Annotated[int, Field(strict=True, ge=1, le=LARGEST_ID)]  # In what's sent
