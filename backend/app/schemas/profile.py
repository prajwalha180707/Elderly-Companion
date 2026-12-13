"""Profile and accessibility preference schemas."""

from __future__ import annotations

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.preferences import (
    BRIGHTNESS_MAX,
    BRIGHTNESS_MIN,
    BRIGHTNESS_STEP,
    TEXT_SCALE_MAX,
    TEXT_SCALE_MIN,
    TEXT_SCALE_STEP,
)
from app.models.profile import GENDERS
from app.schemas.auth import PreferredLanguage
from app.schemas.common import clean_phone

Gender = Literal["female", "male", "other", "prefer_not_to_say"]
Theme = Literal[
    "teal_sage",
    "ocean_blue",
    "warm_sand",
    "forest_green",
    "black_white",
    "lavender_calm",
]

MIN_BIRTH_DATE = date(1900, 1, 1)


def validate_date_of_birth(value: date | None) -> date | None:
    """Reject future or implausible birth dates.

    Age is derived from this single value, so validation here is what keeps
    age and date of birth consistent.
    """
    if value is None:
        return None
    if value > date.today():
        raise ValueError("Date of birth cannot be in the future.")
    if value < MIN_BIRTH_DATE:
        raise ValueError("Please enter a valid date of birth.")
    return value


class ProfileUpdate(BaseModel):
    """Editable profile fields.

    Every field is optional so a client can send only what changed. Sending
    ``null`` clears an optional field; name and language cannot be cleared.
    """

    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    preferred_language: PreferredLanguage | None = None
    date_of_birth: date | None = None
    gender: Gender | None = None
    phone: str | None = Field(default=None, max_length=20)

    @field_validator("full_name")
    @classmethod
    def _clean_name(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Full name cannot be empty.")
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be between 2 and 120 characters.")
        return cleaned

    @field_validator("preferred_language")
    @classmethod
    def _language_required(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Preferred language cannot be empty.")
        return value

    @field_validator("date_of_birth")
    @classmethod
    def _birth_date(cls, value: date | None) -> date | None:
        return validate_date_of_birth(value)

    @field_validator("phone")
    @classmethod
    def _phone(cls, value: str | None) -> str | None:
        return clean_phone(value)


class ProfileResponse(BaseModel):
    """Combined account and profile details. Never includes credentials."""

    user_id: UUID
    full_name: str
    email: str
    is_admin: bool
    preferred_language: str
    date_of_birth: date | None
    age: int | None = Field(
        default=None,
        description="Completed years calculated from date_of_birth; never stored.",
    )
    gender: str | None
    phone: str | None
    created_at: datetime
    updated_at: datetime


class PreferenceUpdate(BaseModel):
    """Accessibility and notification choices.

    The two percentage scales are validated against their documented range and
    step so the stored value always matches what the sliders can produce.
    """

    model_config = ConfigDict(extra="forbid")

    text_scale: int | None = Field(
        default=None, ge=TEXT_SCALE_MIN, le=TEXT_SCALE_MAX
    )
    theme: Theme | None = None
    brightness: int | None = Field(
        default=None, ge=BRIGHTNESS_MIN, le=BRIGHTNESS_MAX
    )
    high_contrast: bool | None = None
    read_aloud: bool | None = None
    speech_speed: float | None = Field(default=None, ge=0.5, le=2.0)
    simplified_navigation: bool | None = None
    notification_reminders: bool | None = None
    notification_family: bool | None = None

    @field_validator("text_scale")
    @classmethod
    def _text_scale_step(cls, value: int | None) -> int | None:
        if value is None:
            raise ValueError("Text size cannot be empty.")
        if value % TEXT_SCALE_STEP != 0:
            raise ValueError(f"Text size must change in steps of {TEXT_SCALE_STEP}%.")
        return value

    @field_validator("brightness")
    @classmethod
    def _brightness_step(cls, value: int | None) -> int | None:
        if value is None:
            raise ValueError("Brightness cannot be empty.")
        if value % BRIGHTNESS_STEP != 0:
            raise ValueError(f"Brightness must change in steps of {BRIGHTNESS_STEP}%.")
        return value

    @field_validator("theme")
    @classmethod
    def _theme_required(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Theme cannot be empty.")
        return value

    @field_validator(
        "high_contrast",
        "read_aloud",
        "simplified_navigation",
        "notification_reminders",
        "notification_family",
    )
    @classmethod
    def _boolean_required(cls, value: bool | None) -> bool | None:
        if value is None:
            raise ValueError("This preference cannot be empty.")
        return value

    @field_validator("speech_speed")
    @classmethod
    def _speed_required(cls, value: float | None) -> float | None:
        if value is None:
            raise ValueError("Speech speed cannot be empty.")
        return value


class PreferenceResponse(BaseModel):
    """Stored preferences returned to the owner."""

    model_config = ConfigDict(from_attributes=True)

    text_scale: int
    theme: str
    brightness: int
    high_contrast: bool
    read_aloud: bool
    speech_speed: float
    simplified_navigation: bool
    notification_reminders: bool
    notification_family: bool
    updated_at: datetime


__all__ = [
    "GENDERS",
    "Gender",
    "PreferenceResponse",
    "PreferenceUpdate",
    "ProfileResponse",
    "ProfileUpdate",
    "Theme",
    "validate_date_of_birth",
]
