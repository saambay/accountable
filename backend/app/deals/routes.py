from fastapi import APIRouter

from app.database import reading, writing
from app.deals import rules
from app.deals.schemas import DealChanges, Move, NewDeal
from app.fields import RecordId
from app.responses import success

router = APIRouter(prefix="/api")


@router.get("/deals")
def list_deals() -> dict[str, object]:
    with reading() as connection:
        return success(rules.list_deals(connection))


@router.post("/deals", status_code=201)
def add_deal(new: NewDeal) -> dict[str, object]:
    with writing() as connection:
        return success(rules.add_deal(connection, new.model_dump()))


@router.get("/deals/{deal_id}")
def get_deal(deal_id: RecordId) -> dict[str, object]:
    with reading() as connection:
        return success(rules.get_deal(connection, deal_id))


@router.patch("/deals/{deal_id}")
def edit_deal(deal_id: RecordId, changes: DealChanges) -> dict[str, object]:
    sent = changes.model_dump(exclude_unset=True)
    with writing() as connection:
        return success(rules.edit_deal(connection, deal_id, sent))


@router.delete("/deals/{deal_id}")
def delete_deal(deal_id: RecordId) -> dict[str, object]:
    with writing() as connection:
        rules.delete_deal(connection, deal_id)
    return success(None)


@router.get("/pipeline")
def list_pipeline() -> dict[str, object]:
    with reading() as connection:
        return success(rules.list_pipeline(connection))


@router.post("/deals/{deal_id}/move")
def move_deal(deal_id: RecordId, move: Move) -> dict[str, object]:
    with writing() as connection:
        return success(rules.move_deal(connection, deal_id, move.stage, move.before_deal_id))
