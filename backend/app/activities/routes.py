from fastapi import APIRouter

from app.activities import rules
from app.activities.schemas import ActivityChanges, NewActivity
from app.database import reading, writing
from app.fields import RecordId
from app.responses import success

router = APIRouter(prefix="/api")


@router.post("/activities", status_code=201)
def add_activity(new: NewActivity) -> dict[str, object]:
    with writing() as connection:
        return success(rules.add_activity(connection, new.model_dump()))


@router.patch("/activities/{activity_id}")
def edit_activity(activity_id: RecordId, changes: ActivityChanges) -> dict[str, object]:
    sent = changes.model_dump(exclude_unset=True)
    with writing() as connection:
        return success(rules.edit_activity(connection, activity_id, sent))


@router.delete("/activities/{activity_id}")
def delete_activity(activity_id: RecordId) -> dict[str, object]:
    with writing() as connection:
        rules.delete_activity(connection, activity_id)
    return success(None)


@router.get("/contacts/{contact_id}/timeline")
def contact_timeline(contact_id: RecordId) -> dict[str, object]:
    with reading() as connection:
        return success(rules.contact_timeline(connection, contact_id))


@router.get("/deals/{deal_id}/timeline")
def deal_timeline(deal_id: RecordId) -> dict[str, object]:
    with reading() as connection:
        return success(rules.deal_timeline(connection, deal_id))
