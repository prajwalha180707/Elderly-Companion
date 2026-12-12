"""Shared Pydantic helpers for database-backed resources."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any, TypeVar

from pydantic import BaseModel, ConfigDict, field_validator

_PHONE_PATTERN = re.compile(r"^[0-9+\-\s()]{6,20}$")


class ORMModel(BaseModel):
    """Base for responses built directly from SQLAlchemy instances."""

    model_config = ConfigDict(from_attributes=True)


class TimestampedRead(ORMModel):
    """Common fields for every timestamped user resource."""

    id: Any
    created_at: datetime
    updated_at: datetime


def clean_phone(value: str | None) -> str | None:
    """Trim and validate an optional phone number without inventing one."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if not _PHONE_PATTERN.fullmatch(cleaned):
        raise ValueError("Enter a phone number using digits, spaces, +, - or brackets.")
    return cleaned


def ensure_utc(value: datetime | None) -> datetime | None:
    """Attach UTC to naive datetimes; aware values are converted to UTC."""
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


class PhoneValidatorMixin(BaseModel):
    """Reusable validator for optional phone fields."""

    @field_validator("phone", check_fields=False)
    @classmethod
    def _validate_phone(cls, value: str | None) -> str | None:
        return clean_phone(value)


T = TypeVar("T")


def reject_explicit_null(value: T | None) -> T:
    """Validator for non-nullable columns in PATCH payloads.

    Pydantic only runs the validator when the field is present, so omitting a
    field still means "leave unchanged", while sending ``null`` is rejected
    instead of reaching a NOT NULL constraint.
    """
    if value is None:
        raise ValueError("This field cannot be empty.")
    return value
