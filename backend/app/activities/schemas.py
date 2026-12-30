from pydantic import MISSING

from app.fields import Day, Input, LinkId, LongText, Moment
from app.tables import ActivityType


class ActivityChanges(Input):
    """Only the fields that were sent are changed, so these defaults are never saved.

    A field that can be MISSING may be left out, but it can't be empty.
    """

    type: ActivityType | MISSING = MISSING
    description: LongText | MISSING = MISSING
    occurred_at: Moment | MISSING = MISSING
    follow_up_date: Day | None = None
    done: bool = False


class NewActivity(ActivityChanges):
    """An activity that doesn't say when it happened has happened now."""

    type: ActivityType
    contact_id: LinkId | None = None
    deal_id: LinkId | None = None
    description: LongText
