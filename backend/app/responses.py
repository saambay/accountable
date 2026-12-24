"""Every response has the same shape, and every error is in plain English."""

from collections.abc import Mapping
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

Fields = Mapping[str, str]

HTTP_MESSAGES = {
    404: "There's nothing at this address.",
    405: "That can't be done here.",
}
UNEXPECTED = "Something went wrong. Please try again."
LABELS = {"occurred_at": "when it happened"}
NOT_A_RECORD = "The details sent weren't in a form Accountable understands."


class Problem(Exception):
    """Something the person using the app can put right."""

    status = 400

    def __init__(self, message: str, fields: Fields | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.fields = fields or {}


class NotFound(Problem):
    status = 404

    def __init__(self, kind: str) -> None:
        super().__init__(missing(kind))


class Conflict(Problem):
    status = 409


class Invalid(Problem):
    """Some fields are wrong. Each has its own message."""

    status = 422

    def __init__(self, fields: Fields) -> None:
        super().__init__(" ".join(fields.values()), fields)


def missing(kind: str) -> str:
    return f"That {kind} doesn't exist. It may have been deleted."


def success(data: object) -> dict[str, object]:
    return {"success": True, "data": data, "error": None}


def failure(status: int, message: str, fields: Fields | None = None) -> JSONResponse:
    error = {"message": message, "fields": dict(fields or {})}
    return JSONResponse({"success": False, "data": None, "error": error}, status)


def handle_errors(app: FastAPI) -> None:
    @app.exception_handler(Problem)
    def problem(_request: Request, error: Problem) -> JSONResponse:
        return failure(error.status, error.message, error.fields)

    @app.exception_handler(RequestValidationError)
    def not_valid(_request: Request, error: RequestValidationError) -> JSONResponse:
        return _validation_failure(error.errors())

    @app.exception_handler(HTTPException)
    def http_error(_request: Request, error: HTTPException) -> JSONResponse:
        return failure(error.status_code, HTTP_MESSAGES.get(error.status_code, UNEXPECTED))

    @app.exception_handler(Exception)
    def unexpected(_request: Request, _error: Exception) -> JSONResponse:
        return failure(500, UNEXPECTED)  # The server writes the details to its log.


def _validation_failure(errors: list[dict[str, Any]]) -> JSONResponse:
    if any(error["loc"][0] == "path" for error in errors):
        return failure(404, missing("record"))
    fields = {
        str(error["loc"][1]): _field_message(str(error["loc"][1]), error)
        for error in errors
        if len(error["loc"]) > 1 and error["type"] != "json_invalid"
    }
    if not fields:
        return failure(422, NOT_A_RECORD)
    return failure(422, " ".join(fields.values()), fields)


def _field_message(field: str, error: dict[str, Any]) -> str:
    kind = error["type"]
    limits = error.get("ctx", {})
    label = LABELS.get(field, field.removesuffix("_id").replace("_", " "))
    name = label.capitalize()

    if kind == "extra_forbidden":
        return f"{name} can't be changed here."
    if kind in ("missing", "string_too_short") or error["input"] is None:
        return f"{name} is required."
    if field.endswith("_id"):
        return missing(label)
    if kind == "value_error":
        return str(limits["error"])
    if kind == "string_too_long":
        return f"{name} can be up to {limits['max_length']:,} characters."
    if kind == "string_unicode":  # Such as half of an emoji
        return f"{name} has a character that can't be saved. Type it again."
    if kind == "greater_than_equal":
        return f"{name} can't be less than {limits['ge']:,}."
    if kind == "less_than_equal":
        return f"{name} can't be more than {limits['le']:,}."
    if kind == "enum":
        return f"{name} must be {limits['expected']}."
    if kind.startswith("int"):
        return f"{name} must be a whole number."
    if kind.startswith("datetime") or kind == "timezone_aware":
        return f"{name} must be a date and time."
    if kind.startswith("date"):
        return f"{name} must be a date."
    return f"{name} isn't right."
