from sqlalchemy import Connection

from app.contacts.queries import list_contacts
from app.database import Record, add_record, delete_record, update_record
from app.deals.queries import list_deals
from app.organizations import queries
from app.responses import NotFound
from app.tables import organizations


def list_organizations(connection: Connection) -> list[Record]:
    return queries.list_organizations(connection)


def get_organization(connection: Connection, organization_id: int) -> Record:
    organization = queries.find_organization(connection, organization_id)
    if organization is None:
        raise NotFound("organization")
    return organization


def get_organization_page(connection: Connection, organization_id: int) -> Record:
    return {
        **get_organization(connection, organization_id),
        "contacts": list_contacts(connection, organization_id=organization_id),
        "deals": list_deals(connection, organization_id=organization_id),
    }


def add_organization(connection: Connection, new: Record) -> Record:
    organization_id = add_record(connection, organizations, new)
    return get_organization(connection, organization_id)


def edit_organization(connection: Connection, organization_id: int, changes: Record) -> Record:
    get_organization(connection, organization_id)
    update_record(connection, organizations, organization_id, changes)
    return get_organization(connection, organization_id)


def delete_organization(connection: Connection, organization_id: int) -> None:
    get_organization(connection, organization_id)
    delete_record(connection, organizations, organization_id)
