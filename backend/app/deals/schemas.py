from typing import Annotated

from pydantic import MISSING, Field

from app.fields import Day, Input, LinkId, ShortText, WholeNumber
from app.stages import Stage

LARGEST_VALUE = 999_999_999_999

Value = Annotated[WholeNumber, Field(ge=0, le=LARGEST_VALUE)]
Probability = Annotated[WholeNumber, Field(ge=0, le=100)]


class DealChanges(Input):
    """Only the fields that were sent are changed, so these defaults are never saved."""

    name: ShortText | MISSING = MISSING
    organization_id: LinkId | None = None
    contact_id: LinkId | None = None
    stage: Stage = Stage.NEW
    value: Value | MISSING = MISSING
    probability: Probability | MISSING = MISSING
    close_date: Day | MISSING = MISSING


class NewDeal(DealChanges):
    """A probability or close date that isn't sent takes the stage's usual one."""

    name: ShortText
    value: Value


class Move(Input):
    """A card dropped above another one, or above nothing: at the end of the column."""

    stage: Stage
    before_deal_id: LinkId | None
