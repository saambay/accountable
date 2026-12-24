from app.fields import Input, OptionalLongText, OptionalShortText, ShortText, Website


class NewOrganization(Input):
    name: ShortText
    website: Website = None
    industry: OptionalShortText = None
    notes: OptionalLongText = None


class OrganizationChanges(NewOrganization):
    """Only the fields that were sent are changed, so this default is never saved."""

    name: ShortText = None
