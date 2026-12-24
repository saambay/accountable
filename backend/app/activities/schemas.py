from datetime import UTC, date, datetime
from typing import Annotated

from pydantic import AfterValidator, AwareDatetime
from pydantic_core import PydanticCustomError

from app.fields import Input, LinkId, LongText
from app.tables import ActivityType


def _to_utc(moment: datetime) -> datetime:
    try:
        return moment.astimezone(UTC)
    except OverflowError:  # The first or last day that Python can hold
        raise PydanticCustomError("datetime_range", "Too early or too late") from None


Moment = Annotated[AwareDatetime, AfterValidator(_to_utc)]


class ActivityChanges(Input):
    """Only the fields that were sent are changed, so these defaults are never saved."""

    type: ActivityType = None
    description: LongText = None
    occurred_at: Moment = None
    follow_up_date: date | None = None
    done: bool = False


class NewActivity(ActivityChanges):
    """An activity that doesn't say when it happened has happened now."""

    type: ActivityType
    contact_id: LinkId | None = None
    deal_id: LinkId | None = None
    description: LongText
