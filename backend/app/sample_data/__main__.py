"""What `npm run seed` and `npm run empty` call, once someone has said yes."""

import sys

from sqlalchemy.exc import DatabaseError

from app.database import database_path
from app.sample_data import clear_all, load_sample_data

COMMANDS = {"seed": load_sample_data, "empty": clear_all}


def main(command: str) -> str | None:
    """What went wrong, in plain English."""
    try:
        COMMANDS[command]()
    except DatabaseError as error:
        return f"Accountable couldn't change its data in {database_path()}: {error.orig}."
    return None


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
