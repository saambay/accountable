import os
import tempfile
from collections.abc import Iterator
from pathlib import Path

import pytest

from app.database import close_database, database_path


def pytest_configure(config: pytest.Config) -> None:
    """Keeps the tests away from the app's own data."""
    if "ACCOUNTABLE_DB" not in os.environ:
        folder = tempfile.TemporaryDirectory(prefix="accountable-test-")
        config.add_cleanup(folder.cleanup)
        os.environ["ACCOUNTABLE_DB"] = str(Path(folder.name) / "accountable.db")

    # This asks the app which file it will use, so it holds however the app decides.
    if not database_path().is_relative_to(Path(tempfile.gettempdir()).resolve()):
        pytest.exit("The tests won't start: ACCOUNTABLE_DB isn't a temporary file.", returncode=4)


@pytest.fixture
def temporary_database(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[Path]:
    """A new, empty database file for one test."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "accountable.db"))
    yield database_path()
    close_database()
