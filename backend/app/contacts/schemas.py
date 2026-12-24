from app.fields import Email, Input, LinkId, OptionalShortText, ShortText
from app.tables import Status


class NewContact(Input):
    name: ShortText
    email: Email = None
    phone: OptionalShortText = None
    job_title: OptionalShortText = None
    organization_id: LinkId | None = None
    status: Status = Status.LEAD


class ContactChanges(NewContact):
    """Only the fields that were sent are changed, so this default is never saved."""

    name: ShortText = None
