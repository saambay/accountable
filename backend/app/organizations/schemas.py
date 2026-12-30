from pydantic import MISSING

from app.fields import Input, OptionalLongText, OptionalShortText, ShortText, Website


class OrganizationChanges(Input):
    """Only the fields that were sent are changed, so these defaults are never saved."""

    name: ShortText | MISSING = MISSING
    website: Website = None
    industry: OptionalShortText = None
    notes: OptionalLongText = None


class NewOrganization(OrganizationChanges):
    name: ShortText
