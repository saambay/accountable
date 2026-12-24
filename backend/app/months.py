from datetime import date


def first_of_month(day: date, months_back: int = 0) -> date:
    """The 1st of this day's month, or of one before it."""
    year, month = divmod(day.year * 12 + day.month - 1 - months_back, 12)
    return date(year, month + 1, 1)
