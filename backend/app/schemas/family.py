"""Family Companion schemas."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.common import ORMModel, clean_phone, reject_explicit_null

SharingPermissionKind = Literal["reminders", "wellness", "requests", "care", "profile"]
InvitationStatus = Literal["pending", "accepted", "declined", "revoked", "expired"]


def _clean_family_phone(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = clean_phone(value)
    if cleaned is None:
        return None
    digits = re.sub(r"\D", "", cleaned)
    if not 7 <= len(digits) <= 15:
        raise ValueError("Enter a phone number containing 7 to 15 digits.")
    if "+" in cleaned and not cleaned.startswith("+"):
        raise ValueError("The country code must start with +.")
    if cleaned.count("+") > 1:
        raise ValueError("Enter only one country-code prefix.")
    return f"+{digits}" if cleaned.startswith("+") else digits


class _ContactFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    relationship: str | None = Field(default=None, max_length=80)
    phone: str | None = Field(default=None, max_length=20)
    email: EmailStr | None = None
    is_trusted: bool = False
    notes: str | None = Field(default=None, max_length=4000)

    @field_validator("phone")
    @classmethod
    def _phone(cls, value: str | None) -> str | None:
        return _clean_family_phone(value)


class FamilyContactCreate(_ContactFields):
    full_name: str = Field(min_length=1, max_length=160)

    @field_validator("full_name")
    @classmethod
    def _name(cls, value: str) -> str:
        return value.strip()


class FamilyContactUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=1, max_length=160)
    relationship: str | None = Field(default=None, max_length=80)
    phone: str | None = Field(default=None, max_length=20)
    email: EmailStr | None = None
    is_trusted: bool | None = None
    notes: str | None = Field(default=None, max_length=4000)

    @field_validator("full_name")
    @classmethod
    def _name(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()

    @field_validator("phone")
    @classmethod
    def _phone(cls, value: str | None) -> str | None:
        return _clean_family_phone(value)

    @field_validator("is_trusted")
    @classmethod
    def _trusted(cls, value: bool | None) -> bool | None:
        if value is None:
            raise ValueError("This field cannot be empty.")
        return value


class FamilyContactRead(ORMModel):
    id: UUID
    full_name: str
    relationship: str | None
    phone: str | None
    email: str | None
    is_trusted: bool
    notes: str | None
    created_at: datetime
    updated_at: datetime


class FamilyInvitationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    invited_email: EmailStr
    contact_id: UUID | None = None
    expires_in_days: int = Field(default=7, ge=1, le=30)


class FamilyInvitationRead(ORMModel):
    id: UUID
    contact_id: UUID | None
    invited_email: str
    status: str
    expires_at: datetime
    responded_at: datetime | None
    created_at: datetime


class FamilyInvitationCreated(FamilyInvitationRead):
    invitation_token: str


class FamilyInvitationResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    invitation_token: str = Field(min_length=20, max_length=200)


class SharingPermissionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    contact_id: UUID
    permission: SharingPermissionKind
    is_granted: bool = False


class SharingPermissionUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_granted: bool


class SharingPermissionRead(ORMModel):
    id: UUID
    contact_id: UUID
    permission: str
    is_granted: bool
    granted_at: datetime | None
    revoked_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ConsentRecordCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    contact_id: UUID | None = None
    consent_type: SharingPermissionKind
    is_granted: bool
    note: str | None = Field(default=None, max_length=1000)


class ConsentRecordRead(ORMModel):
    id: UUID
    contact_id: UUID | None
    consent_type: str
    is_granted: bool
    note: str | None
    recorded_at: datetime


class AssistanceRequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=160)
    details: str | None = Field(default=None, max_length=2000)

    @field_validator("title")
    @classmethod
    def _title(cls, value: str) -> str:
        return value.strip()


class AssistanceRequestStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["accepted", "resolved"]


class AssistanceRequestRead(ORMModel):
    id: UUID
    user_id: UUID
    title: str
    details: str | None
    status: Literal["open", "accepted", "resolved", "cancelled"]
    responded_by_user_id: UUID | None
    responded_at: datetime | None
    created_at: datetime
    updated_at: datetime


class EmergencyContactCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=1, max_length=160)
    relationship: str | None = Field(default=None, max_length=80)
    phone: str = Field(min_length=6, max_length=20)
    priority: int = Field(default=1, ge=1, le=10)

    @field_validator("full_name")
    @classmethod
    def _name(cls, value: str) -> str:
        return value.strip()

    @field_validator("phone")
    @classmethod
    def _phone(cls, value: str) -> str:
        cleaned = clean_phone(value)
        if cleaned is None:
            raise ValueError("A phone number is required for an emergency contact.")
        return cleaned


class EmergencyContactUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=1, max_length=160)
    relationship: str | None = Field(default=None, max_length=80)
    phone: str | None = Field(default=None, min_length=6, max_length=20)
    priority: int | None = Field(default=None, ge=1, le=10)

    @field_validator("full_name")
    @classmethod
    def _name(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()

    @field_validator("phone")
    @classmethod
    def _phone(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Phone number cannot be empty.")
        return clean_phone(value)

    @field_validator("priority")
    @classmethod
    def _priority(cls, value: int | None) -> int | None:
        if value is None:
            raise ValueError("Priority cannot be empty.")
        return value


class EmergencyContactRead(ORMModel):
    id: UUID
    full_name: str
    relationship: str | None
    phone: str
    priority: int
    created_at: datetime
    updated_at: datetime


__all__ = [
    "ConsentRecordCreate",
    "ConsentRecordRead",
    "EmergencyContactCreate",
    "EmergencyContactRead",
    "EmergencyContactUpdate",
    "FamilyContactCreate",
    "FamilyContactRead",
    "FamilyContactUpdate",
    "FamilyInvitationCreate",
    "FamilyInvitationRead",
    "SharingPermissionCreate",
    "SharingPermissionRead",
    "SharingPermissionUpdate",
]
