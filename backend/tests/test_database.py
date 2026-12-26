import sqlite3
from collections.abc import Mapping
from datetime import UTC, date, datetime, timedelta, timezone
from pathlib import Path

import pytest
from sqlalchemy import Connection, Table, delete, func, insert, select
from sqlalchemy.exc import IntegrityError, StatementError

from app.database import create_tables, database_path, reading, writing
from app.tables import activities, app_meta, contacts, deals, events, organizations

NOW = datetime(2026, 6, 15, 12, tzinfo=UTC)
TIMES = {"created_at": NOW, "updated_at": NOW}

ORGANIZATION = {"name": "Northwind Traders", **TIMES}
CONTACT = {"name": "Sam Rivera", "status": "Lead", **TIMES}
DEAL = {
    "name": "Yearly plan",
    "stage": "New",
    "value": 12_500,
    "probability": 10,
    "close_date": date(2026, 7, 1),
    "position": 0,
    **TIMES,
}
ACTIVITY = {"type": "Call", "description": "Said hello", "occurred_at": NOW, **TIMES}
EVENT = {"kind": "stage_changed", "from_value": "New", "to_value": "Won", "occurred_at": NOW}


@pytest.fixture(autouse=True)
def tables(temporary_database: Path) -> None:
    create_tables()


def add(connection: Connection, table: Table, values: Mapping[str, object]) -> int:
    return connection.execute(insert(table).values(values).returning(table.c.id)).scalar_one()


def count(connection: Connection, table: Table) -> int:
    return connection.execute(select(func.count()).select_from(table)).scalar_one()


def test_creating_the_tables_again_keeps_the_data() -> None:
    with writing() as connection:
        add(connection, organizations, ORGANIZATION)

    create_tables()

    with reading() as connection:
        assert count(connection, organizations) == 1


def test_the_folder_for_the_database_is_made_when_it_is_missing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "new" / "folder" / "accountable.db"))

    create_tables()

    assert database_path().exists()


def test_a_failed_change_saves_nothing() -> None:
    with pytest.raises(RuntimeError), writing() as connection:
        add(connection, organizations, ORGANIZATION)
        raise RuntimeError

    with reading() as connection:
        assert count(connection, organizations) == 0


def test_a_change_locks_the_database_from_its_start() -> None:
    other = sqlite3.connect(database_path(), timeout=0, isolation_level=None)
    try:
        with writing(), pytest.raises(sqlite3.OperationalError, match="locked"):
            other.execute("BEGIN IMMEDIATE")
        with reading():
            other.execute("BEGIN IMMEDIATE")
    finally:
        other.close()


def test_times_are_stored_in_utc() -> None:
    new_york = timezone(timedelta(hours=-4))
    created_at = datetime(2026, 6, 15, 22, tzinfo=new_york)
    with writing() as connection:
        add(connection, organizations, ORGANIZATION | {"created_at": created_at})
        stored = connection.execute(select(organizations.c.created_at)).scalar_one()

    assert stored == datetime(2026, 6, 16, 2, tzinfo=UTC)
    assert stored.tzinfo is UTC


def test_a_time_without_a_time_zone_is_refused() -> None:
    with pytest.raises(StatementError, match="time zone"), writing() as connection:
        add(connection, organizations, ORGANIZATION | {"created_at": datetime(2026, 6, 15)})


@pytest.mark.parametrize("table", [activities, events])
def test_an_entry_belongs_to_exactly_one_contact_or_deal(table: Table) -> None:
    entry = ACTIVITY if table is activities else EVENT
    with writing() as connection:
        contact_id = add(connection, contacts, CONTACT)
        deal_id = add(connection, deals, DEAL)
        add(connection, table, entry | {"contact_id": contact_id})
        add(connection, table, entry | {"deal_id": deal_id})

    for owners in ({}, {"contact_id": contact_id, "deal_id": deal_id}):
        with pytest.raises(IntegrityError, match="one_owner"), writing() as connection:
            add(connection, table, entry | owners)


@pytest.mark.parametrize(
    ("table", "values"),
    [
        (organizations, ORGANIZATION | {"name": ""}),
        (contacts, CONTACT | {"name": ""}),
        (contacts, CONTACT | {"organization_id": 99}),
        (deals, DEAL | {"name": ""}),
        (deals, DEAL | {"value": -1}),
        (deals, DEAL | {"probability": 101}),
        (deals, DEAL | {"probability": -1}),
        (deals, DEAL | {"stage": "Won", "probability": 99}),
        (deals, DEAL | {"stage": "Lost", "probability": 1}),
        (deals, DEAL | {"contact_id": 99}),
        (deals, DEAL | {"expected_close_date": date(2026, 7, 1)}),
    ],
)
def test_the_database_refuses_what_the_rules_do_not_allow(
    table: Table, values: dict[str, object]
) -> None:
    with pytest.raises(IntegrityError), writing() as connection:
        add(connection, table, values)


@pytest.mark.parametrize(
    ("table", "values"),
    [
        (contacts, CONTACT | {"status": "Friend"}),
        (deals, DEAL | {"stage": "Paused"}),
        (activities, ACTIVITY | {"type": "Fax"}),
        (events, EVENT | {"kind": "sneezed"}),
    ],
)
def test_the_database_refuses_unknown_choices(table: Table, values: dict[str, object]) -> None:
    with pytest.raises((IntegrityError, StatementError)), writing() as connection:
        add(connection, table, values)


def test_deleting_an_organization_clears_the_links_to_it() -> None:
    with writing() as connection:
        organization_id = add(connection, organizations, ORGANIZATION)
        add(connection, contacts, CONTACT | {"organization_id": organization_id})
        add(connection, deals, DEAL | {"organization_id": organization_id})
        connection.execute(delete(organizations))

        assert connection.scalars(select(contacts.c.organization_id)).all() == [None]
        assert connection.scalars(select(deals.c.organization_id)).all() == [None]


def test_record_numbers_are_never_reused() -> None:
    with writing() as connection:
        first = add(connection, organizations, ORGANIZATION)
        connection.execute(delete(organizations))
        second = add(connection, organizations, ORGANIZATION)

    assert second > first


def test_a_fact_about_the_app_is_kept_once() -> None:
    with writing() as connection:
        connection.execute(insert(app_meta).values(key="sample_data", value="loaded"))

    with pytest.raises(IntegrityError), writing() as connection:
        connection.execute(insert(app_meta).values(key="sample_data", value="again"))
