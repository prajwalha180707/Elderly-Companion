"""Digital Services schemas: saved services and application records."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import ORMModel

MutableApplicationStatus = Literal["draft", "cancelled"]
ServiceLocale = Literal["en", "hi", "kn"]


class SavedServiceCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    service_id: UUID


class SavedServiceRead(ORMModel):
    id: UUID
    service_id: UUID
    saved_at: datetime


class ServiceApplicationCreate(BaseModel):
    """A draft application record. Submission cannot be claimed here."""

    model_config = ConfigDict(extra="forbid")

    service_id: UUID | None = None
    reference_number: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=4000)


class ServiceApplicationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reference_number: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=4000)
    status: MutableApplicationStatus | None = None

    @field_validator("status")
    @classmethod
    def _status(cls, value: str | None) -> str | None:
        # The database knows more statuses for future verified integrations,
        # but no client may mark an application submitted without one.
        if value is None:
            raise ValueError("Status cannot be empty.")
        return value


class ServiceApplicationRead(ORMModel):
    id: UUID
    service_id: UUID | None
    reference_number: str | None
    status: str
    submitted_at: datetime | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class ServiceCategoryRead(ORMModel):
    id: UUID
    slug: str
    title: str
    description: str | None
    sort_order: int
    requested_locale: ServiceLocale = "en"
    resolved_locale: ServiceLocale | None = None
    is_fallback: bool = False


class ServiceRead(ORMModel):
    id: UUID
    category_id: UUID
    slug: str
    name: str
    description: str | None
    provider: str | None
    official_url: str
    is_verified: bool
    verified_at: datetime | None
    is_active: bool
    requested_locale: ServiceLocale = "en"
    resolved_locale: ServiceLocale | None = None
    is_fallback: bool = False


__all__ = [
    "SavedServiceCreate",
    "SavedServiceRead",
    "ServiceApplicationCreate",
    "ServiceApplicationRead",
    "ServiceApplicationUpdate",
    "ServiceCategoryRead",
    "ServiceRead",
]
