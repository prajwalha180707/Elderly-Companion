"""Authentication request and response schemas."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field, field_validator

PreferredLanguage = Literal["en", "hi", "kn"]


class RegisterRequest(BaseModel):
    """Account creation payload."""

    full_name: str = Field(
        min_length=2,
        max_length=120,
        description="Name shown to the user, for example 'Kamala Devi'.",
    )
    email: EmailStr = Field(description="Email address used to sign in.")
    password: str = Field(
        min_length=8,
        max_length=128,
        description="At least 8 characters with one letter and one digit.",
    )
    preferred_language: PreferredLanguage = Field(
        default="en", description="Interface language: en, hi or kn."
    )

    @field_validator("full_name")
    @classmethod
    def _clean_full_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be between 2 and 120 characters.")
        return cleaned

    @field_validator("password")
    @classmethod
    def _check_password_strength(cls, value: str) -> str:
        if not any(character.isalpha() for character in value):
            raise ValueError("Password must contain at least one letter.")
        if not any(character.isdigit() for character in value):
            raise ValueError("Password must contain at least one digit.")
        return value


class LoginRequest(BaseModel):
    """Credential login payload."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    """Refresh-token payload.

    Accepts either ``refresh_token`` (the field name returned by this API) or
    the shorter ``token`` alias for convenience.
    """

    refresh_token: str = Field(
        min_length=1,
        validation_alias=AliasChoices("refresh_token", "token"),
        description="A token previously issued with type 'refresh'.",
    )


class UserResponse(BaseModel):
    """Public representation of an account. Never includes credentials."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    full_name: str
    email: EmailStr
    preferred_language: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TokenResponse(BaseModel):
    """Token pair returned by register/login/refresh."""

    access_token: str
    refresh_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int = Field(
        description="Access token lifetime in seconds.",
        examples=[1800],
    )
