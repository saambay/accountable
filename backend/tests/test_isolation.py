import os
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parents[2]
REAL_DATABASE = ROOT / "backend" / "data" / "accountable.db"


def start_tests(database: str | None, **variables: str) -> subprocess.CompletedProcess[str]:
    """Starts pytest in a program of its own, without running any test."""
    env = {name: value for name, value in os.environ.items() if name != "ACCOUNTABLE_DB"}
    if database is not None:
        env["ACCOUNTABLE_DB"] = database
    env |= variables
    command = [sys.executable, "-m", "pytest", "--collect-only", "-q", "backend/tests/test_api.py"]
    return subprocess.run(command, cwd=ROOT, env=env, capture_output=True, text=True, check=False)


@pytest.mark.parametrize("database", [str(REAL_DATABASE), "", "accountable.db"])
def test_the_tests_refuse_to_start_without_a_temporary_database(database: str) -> None:
    result = start_tests(database)

    assert result.returncode != 0
    assert "ACCOUNTABLE_DB isn't a temporary file" in result.stdout + result.stderr


def test_the_apps_own_data_is_refused_even_inside_the_temporary_folder() -> None:
    # As when the whole project was copied into the temporary folder
    result = start_tests(str(REAL_DATABASE), TMPDIR=str(ROOT), TEMP=str(ROOT), TMP=str(ROOT))

    assert result.returncode != 0
    assert "ACCOUNTABLE_DB isn't a temporary file" in result.stdout + result.stderr


def test_the_tests_make_a_temporary_database_when_none_is_named() -> None:
    assert start_tests(None).returncode == 0


def test_the_tests_accept_a_temporary_database(tmp_path: Path) -> None:
    assert start_tests(str(tmp_path / "accountable.db")).returncode == 0


def test_the_app_uses_its_own_database_when_none_is_named(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.database import database_path

    monkeypatch.delenv("ACCOUNTABLE_DB")

    assert database_path() == REAL_DATABASE
