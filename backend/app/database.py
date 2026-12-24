import os
from pathlib import Path

DEFAULT_PATH = Path(__file__).parents[1] / "data" / "accountable.db"


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_PATH).resolve()
