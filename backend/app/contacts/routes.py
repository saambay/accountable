from fastapi import APIRouter

from app.contacts import rules
from app.contacts.schemas import ContactChanges, NewContact
from app.database import reading, writing
from app.fields import RecordId
from app.responses import success

router = APIRouter(prefix="/api/contacts")


@router.get("")
def list_contacts() -> dict[str, object]:
    with reading() as connection:
        return success(rules.list_contacts(connection))


@router.post("", status_code=201)
def add_contact(new: NewContact) -> dict[str, object]:
    with writing() as connection:
        return success(rules.add_contact(connection, new.model_dump()))


@router.get("/{contact_id}")
def get_contact(contact_id: RecordId) -> dict[str, object]:
    with reading() as connection:
        return success(rules.get_contact_page(connection, contact_id))


@router.patch("/{contact_id}")
def edit_contact(contact_id: RecordId, changes: ContactChanges) -> dict[str, object]:
    sent = changes.model_dump(exclude_unset=True)
    with writing() as connection:
        return success(rules.edit_contact(connection, contact_id, sent))


@router.delete("/{contact_id}")
def delete_contact(contact_id: RecordId) -> dict[str, object]:
    with writing() as connection:
        rules.delete_contact(connection, contact_id)
    return success(None)
