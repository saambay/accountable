from fastapi import APIRouter

from app.database import reading, writing
from app.fields import RecordId
from app.organizations import rules
from app.organizations.schemas import NewOrganization, OrganizationChanges
from app.responses import success

router = APIRouter(prefix="/api/organizations")


@router.get("")
def list_organizations() -> dict[str, object]:
    with reading() as connection:
        return success(rules.list_organizations(connection))


@router.post("", status_code=201)
def add_organization(new: NewOrganization) -> dict[str, object]:
    with writing() as connection:
        return success(rules.add_organization(connection, new.model_dump()))


@router.get("/{organization_id}")
def get_organization(organization_id: RecordId) -> dict[str, object]:
    with reading() as connection:
        return success(rules.get_organization_page(connection, organization_id))


@router.patch("/{organization_id}")
def edit_organization(organization_id: RecordId, changes: OrganizationChanges) -> dict[str, object]:
    sent = changes.model_dump(exclude_unset=True)
    with writing() as connection:
        return success(rules.edit_organization(connection, organization_id, sent))


@router.delete("/{organization_id}")
def delete_organization(organization_id: RecordId) -> dict[str, object]:
    with writing() as connection:
        rules.delete_organization(connection, organization_id)
    return success(None)
