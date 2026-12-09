"""Request validation mirroring the Jakarta Bean Validation rules of the old DTOs.
The first problem found is reported as "<field>: <message>" with HTTP 400."""
from __future__ import annotations

import re

from .errors import ApiError

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+$")


def body_dict(data) -> dict:
    if not isinstance(data, dict):
        raise ApiError(400, "Invalid or missing JSON request body.")
    return data


def _fail(field: str, message: str):
    raise ApiError(400, f"{field}: {message}")


def text(data: dict, field: str, *, required=False, min_len=None, max_len=None, email=False,
         pattern=None, pattern_message=None):
    """Returns the string (untrimmed, like Jackson) or None when optional and absent."""
    value = data.get(field)
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        value = str(value)
    if value is not None and not isinstance(value, str):
        _fail(field, "must be text")
    if required and (value is None or not value.strip()):
        _fail(field, "must not be blank")
    if value is None:
        return None
    if email and value.strip() and not _EMAIL_RE.match(value.strip()):
        _fail(field, "must be a well-formed email address")
    if min_len is not None or max_len is not None:
        lo = min_len or 0
        hi = max_len if max_len is not None else 2147483647
        if not lo <= len(value) <= hi:
            _fail(field, f"size must be between {lo} and {hi}")
    if pattern and not re.fullmatch(pattern, value):
        _fail(field, pattern_message or f'must match "{pattern}"')
    return value


def integer(data: dict, field: str, *, minimum=None, required=True) -> int:
    value = data.get(field)
    if value is None:
        if required:
            _fail(field, f"must be greater than or equal to {minimum}" if minimum is not None else "must not be null")
        return 0
    if isinstance(value, bool):
        _fail(field, "must be a number")
    if isinstance(value, str):
        try:
            value = float(value)
        except ValueError:
            _fail(field, "must be a number")
    if not isinstance(value, (int, float)):
        _fail(field, "must be a number")
    if isinstance(value, float):
        if not value.is_integer():
            _fail(field, "must be a whole number")
        value = int(value)
    if minimum is not None and value < minimum:
        _fail(field, f"must be greater than or equal to {minimum}")
    return value
