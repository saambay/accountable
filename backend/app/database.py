import os
from collections.abc import Generator
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path
from sqlite3 import Connection as SqliteConnection
from typing import Any

from sqlalchemy import (
    URL,
    Connection,
    Engine,
    Table,
    create_engine,
    delete,
    event,
    insert,
    select,
    update,
)

from app import clock
from app.tables import metadata

Record = dict[str, Any]

DEFAULT_PATH = Path(__file__).parents[1] / "data" / "accountable.db"
LOCK_TIMEOUT_SECONDS = 10


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_PATH).resolve()


def create_tables() -> None:
    """Creates any that are missing, and leaves the rest as they are."""
    database_path().parent.mkdir(parents=True, exist_ok=True)
    with writing() as connection:
        metadata.create_all(connection)


@contextmanager
def reading() -> Generator[Connection]:
    with _engine(database_path()).connect() as connection:
        yield connection


@contextmanager
def writing() -> Generator[Connection]:
    """Saves everything done inside it together, or nothing at all if any of it fails."""
    engine = _engine(database_path()).execution_options(begin="BEGIN IMMEDIATE")
    with engine.begin() as connection:
        yield connection


def close_database() -> None:
    _engine(database_path()).dispose()
    _engine.cache_clear()


def add_record(connection: Connection, table: Table, values: Record) -> int:
    now = clock.now()
    row = {**values, "created_at": now, "updated_at": now}
    return insert_row(connection, table, row)


def insert_row(connection: Connection, table: Table, row: Record) -> int:
    """Saves a row exactly as it's given, and returns its number."""
    return connection.execute(insert(table).values(row).returning(table.c.id)).scalar_one()


def update_record(connection: Connection, table: Table, record_id: int, changes: Record) -> None:
    row = {**changes, "updated_at": clock.now()}
    connection.execute(update(table).where(table.c.id == record_id).values(row))


def delete_record(connection: Connection, table: Table, record_id: int) -> None:
    connection.execute(delete(table).where(table.c.id == record_id))


def record_exists(connection: Connection, table: Table, record_id: int) -> bool:
    return connection.scalar(select(table.c.id).where(table.c.id == record_id)) is not None


@lru_cache
def _engine(path: Path) -> Engine:
    url = URL.create("sqlite", database=str(path))
    engine = create_engine(url, connect_args={"timeout": LOCK_TIMEOUT_SECONDS})
    event.listen(engine, "connect", _prepare)
    event.listen(engine, "begin", _begin)
    return engine


def _prepare(connection: SqliteConnection, _record: object) -> None:
    connection.isolation_level = None  # Stops Python starting transactions its own way: see _begin.
    connection.execute("PRAGMA foreign_keys = ON")  # SQLite leaves them off for every connection.


def _begin(connection: Connection) -> None:
    # A change locks the database from its start, so two at once can't both act on the old data.
    connection.exec_driver_sql(connection.get_execution_options().get("begin", "BEGIN"))
