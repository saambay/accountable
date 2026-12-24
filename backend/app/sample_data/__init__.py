"""The made-up records that Accountable comes with, and clearing everything away."""

from sqlalchemy import Connection, delete, insert, select

from app.database import create_tables, writing
from app.sample_data.records import add_sample_records
from app.tables import app_meta, metadata

# This entry in app_meta tells a new database from one that was emptied.
SET_UP = "sample_data"
LOADED, CLEARED = "loaded", "cleared"


def load_on_first_start() -> None:
    """Fills a new database, and leaves any other as it is."""
    create_tables()
    with writing() as connection:
        if connection.scalar(select(app_meta.c.value).where(app_meta.c.key == SET_UP)) is None:
            add_sample_records(connection)
            _record_set_up(connection, LOADED)


def load_sample_data() -> None:
    """Deletes everything and starts again from the sample data."""
    create_tables()
    with writing() as connection:
        _delete_everything(connection)
        add_sample_records(connection)
        _record_set_up(connection, LOADED)


def clear_all() -> None:
    """Deletes everything and leaves the app empty."""
    create_tables()
    with writing() as connection:
        _delete_everything(connection)
        _record_set_up(connection, CLEARED)


def _delete_everything(connection: Connection) -> None:
    for table in reversed(metadata.sorted_tables):  # Those with links to others go first.
        connection.execute(delete(table))


def _record_set_up(connection: Connection, how: str) -> None:
    connection.execute(insert(app_meta).values(key=SET_UP, value=how))
