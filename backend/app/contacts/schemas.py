from pydantic import MISSING

from app.fields import Email, Input, LinkId, OptionalShortText, ShortText
from app.tables import Status


class ContactChanges(Input):
    """Only the fields that were sent are changed, so these defaults are never saved."""

    name: ShortText | MISSING = MISSING
    email: Email = None
    phone: OptionalShortText = None
    job_title: OptionalShortText = None
    organization_id: LinkId | None = None
    status: Status = Status.LEAD


class NewContact(ContactChanges):
    name: ShortText
