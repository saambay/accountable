"""The database's tables. It enforces the rules here even if the code above it has a mistake."""

from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Dialect,
    Enum,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    TypeDecorator,
)

from app.stages import CLOSED_STAGES, USUAL_PROBABILITY, Stage


class Status(StrEnum):
    """The statuses of a contact, in order."""

    LEAD = "Lead"
    QUALIFIED = "Qualified"
    CUSTOMER = "Customer"


class ActivityType(StrEnum):
    NOTE = "Note"
    CALL = "Call"
    EMAIL = "Email"


class EventKind(StrEnum):
    """What the app records by itself."""

    DEAL_ADDED = "deal_added"
    STAGE_CHANGED = "stage_changed"
    STATUS_CHANGED = "status_changed"


class UtcDateTime(TypeDecorator[datetime]):
    """SQLite stores no time zone, so every time goes in and comes out as UTC."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("A time needs a time zone")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        return None if value is None else value.replace(tzinfo=UTC)


metadata = MetaData()


def choice(options: type[StrEnum], name: str) -> Enum:
    return Enum(
        options,
        name=name,
        native_enum=False,
        create_constraint=True,
        values_callable=lambda choices: [option.value for option in choices],
    )


def id_column() -> Column[int]:
    return Column("id", Integer, primary_key=True)


def name_column() -> Column[str]:
    return Column("name", String, CheckConstraint("name <> ''", name="name_given"), nullable=False)


def link(column: str, target: str, on_delete: str) -> Column[int]:
    return Column(column, ForeignKey(f"{target}.id", ondelete=on_delete), index=True)


def times() -> tuple[Column[datetime], Column[datetime]]:
    return (
        Column("created_at", UtcDateTime, nullable=False),
        Column("updated_at", UtcDateTime, nullable=False),
    )


def one_owner() -> CheckConstraint:
    return CheckConstraint("(contact_id IS NULL) <> (deal_id IS NULL)", name="one_owner")


# sqlite_autoincrement never reuses a number, so an old browser tab can't change the wrong record.
organizations = Table(
    "organizations",
    metadata,
    id_column(),
    name_column(),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    *times(),
    sqlite_autoincrement=True,
)

contacts = Table(
    "contacts",
    metadata,
    id_column(),
    name_column(),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    link("organization_id", "organizations", "SET NULL"),
    Column("status", choice(Status, "status"), nullable=False),
    *times(),
    sqlite_autoincrement=True,
)

deals = Table(
    "deals",
    metadata,
    id_column(),
    name_column(),
    link("organization_id", "organizations", "SET NULL"),
    link("contact_id", "contacts", "SET NULL"),
    Column("stage", choice(Stage, "stage"), nullable=False, index=True),
    Column("value", Integer, CheckConstraint("value >= 0", name="value_range"), nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    # Remembered while a deal is won or lost, and empty while it's open.
    Column("expected_close_date", Date),
    Column("position", Integer, nullable=False),
    *times(),
    CheckConstraint("probability BETWEEN 0 AND 100", name="probability_range"),
    *(
        CheckConstraint(
            f"stage <> '{stage}' OR probability = {USUAL_PROBABILITY[stage]}",
            name=f"{stage.lower()}_probability",
        )
        for stage in CLOSED_STAGES
    ),
    CheckConstraint(
        f"expected_close_date IS NULL OR stage IN ('{Stage.WON}', '{Stage.LOST}')",
        name="open_has_no_remembered_date",
    ),
    sqlite_autoincrement=True,
)

activities = Table(
    "activities",
    metadata,
    id_column(),
    Column("type", choice(ActivityType, "type"), nullable=False),
    link("contact_id", "contacts", "CASCADE"),
    link("deal_id", "deals", "CASCADE"),
    Column("description", Text, nullable=False),
    Column("occurred_at", UtcDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done_at", UtcDateTime),
    *times(),
    one_owner(),
    sqlite_autoincrement=True,
)

events = Table(
    "events",
    metadata,
    id_column(),
    Column("kind", choice(EventKind, "kind"), nullable=False),
    link("contact_id", "contacts", "CASCADE"),
    link("deal_id", "deals", "CASCADE"),
    Column("from_value", String),
    Column("to_value", String, nullable=False),
    Column("occurred_at", UtcDateTime, nullable=False),
    one_owner(),
    sqlite_autoincrement=True,
)

app_meta = Table(
    "app_meta",
    metadata,
    Column("key", String, primary_key=True),
    Column("value", String, nullable=False),
)
