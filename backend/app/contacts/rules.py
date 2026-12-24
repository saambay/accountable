from sqlalchemy import Connection

from app.activities.queries import add_event
from app.contacts import queries
from app.database import Record, add_record, delete_record, record_exists, update_record
from app.deals.queries import list_deals
from app.responses import Invalid, NotFound, missing
from app.tables import EventKind, Status, contacts, organizations


def list_contacts(connection: Connection) -> list[Record]:
    return queries.list_contacts(connection)


def get_contact(connection: Connection, contact_id: int) -> Record:
    contact = queries.find_contact(connection, contact_id)
    if contact is None:
        raise NotFound("contact")
    return contact


def get_contact_page(connection: Connection, contact_id: int) -> Record:
    return {
        **get_contact(connection, contact_id),
        "deals": list_deals(connection, contact_id=contact_id),
    }


def add_contact(connection: Connection, new: Record) -> Record:
    _check_organization(connection, new)
    contact_id = add_record(connection, contacts, new)
    return get_contact(connection, contact_id)


def edit_contact(connection: Connection, contact_id: int, changes: Record) -> Record:
    contact = get_contact(connection, contact_id)
    _check_organization(connection, changes)
    details = {field: value for field, value in changes.items() if field != "status"}
    update_record(connection, contacts, contact_id, details)
    change_status(connection, contact_id, changes.get("status", contact["status"]))
    return get_contact(connection, contact_id)


def delete_contact(connection: Connection, contact_id: int) -> None:
    get_contact(connection, contact_id)
    delete_record(connection, contacts, contact_id)


def change_status(connection: Connection, contact_id: int, status: Status) -> None:
    """Changes a contact's status and records it in their timeline, if it's different."""
    before = get_contact(connection, contact_id)["status"]
    if status == before:
        return
    update_record(connection, contacts, contact_id, {"status": status})
    add_event(connection, EventKind.STATUS_CHANGED, before, status, contact_id=contact_id)


def _check_organization(connection: Connection, fields: Record) -> None:
    organization_id = fields.get("organization_id")
    if organization_id and not record_exists(connection, organizations, organization_id):
        raise Invalid({"organization_id": missing("organization")})
