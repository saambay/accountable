from datetime import date
from typing import Annotated

from pydantic import Field

from app.fields import Input, LinkId, ShortText, WholeNumber
from app.stages import Stage

LARGEST_VALUE = 999_999_999_999

Value = Annotated[WholeNumber, Field(ge=0, le=LARGEST_VALUE)]
Probability = Annotated[WholeNumber, Field(ge=0, le=100)]


class NewDeal(Input):
    """A probability or close date that isn't sent takes the stage's usual one."""

    name: ShortText
    organization_id: LinkId | None = None
    contact_id: LinkId | None = None
    stage: Stage = Stage.NEW
    value: Value
    probability: Probability = None
    close_date: date = None


class DealChanges(NewDeal):
    """Only the fields that were sent are changed, so these defaults are never saved."""

    name: ShortText = None
    value: Value = None


class Move(Input):
    """A card dropped above another one, or above nothing: at the end of the column."""

    stage: Stage
    before_deal_id: LinkId | None
