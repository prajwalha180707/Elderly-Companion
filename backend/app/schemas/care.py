"""Elderly Care request and response schemas."""

from __future__ import annotations

import re
from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.common import ORMModel, clean_phone, ensure_utc, reject_explicit_null

AppointmentStatus = Literal["scheduled", "completed", "cancelled", "missed"]
FacilityType = Literal["hospital", "clinic", "pharmacy", "laboratory", "other"]
DocumentType = Literal["prescription", "report", "scan", "insurance", "other"]
HealthRecordType = Literal["condition", "allergy", "vital", "note", "immunisation"]
ReminderKind = Literal["medicine", "appointment", "checkup"]
ReminderFrequency = Literal["once", "daily"]

_REMINDER_TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


class _DoctorFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    speciality: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=20)
    email: str | None = Field(default=None, max_length=320)
    clinic_name: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=4000)

    @field_validator("phone")
    @classmethod
    def _phone(cls, value: str | None) -> str | None:
        return clean_phone(value)


class DoctorCreate(_DoctorFields):
    full_name: str = Field(min_length=1, max_length=160)

    @field_validator("full_name")
    @classmethod
    def _name(cls, value: str) -> str:
        return value.strip()


class DoctorUpdate(_DoctorFields):
    full_name: str | None = Field(default=None, min_length=1, max_length=160)

    @field_validator("full_name")
    @classmethod
    def _name(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()


class DoctorRead(ORMModel):
    id: UUID
    full_name: str
    speciality: str | None
    phone: str | None
    email: str | None
    clinic_name: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class _FacilityFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    facility_type: FacilityType | None = None
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=2000)
    notes: str | None = Field(default=None, max_length=4000)

    @field_validator("phone")
    @classmethod
    def _phone(cls, value: str | None) -> str | None:
        return clean_phone(value)


class FacilityCreate(_FacilityFields):
    name: str = Field(min_length=1, max_length=200)

    @field_validator("name")
    @classmethod
    def _name(cls, value: str) -> str:
        return value.strip()


class FacilityUpdate(_FacilityFields):
    name: str | None = Field(default=None, min_length=1, max_length=200)

    @field_validator("name")
    @classmethod
    def _name(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()


class FacilityRead(ORMModel):
    id: UUID
    name: str
    facility_type: str | None
    phone: str | None
    address: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class _AppointmentFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    doctor_id: UUID | None = None
    facility_id: UUID | None = None
    location: str | None = Field(default=None, max_length=250)
    notes: str | None = Field(default=None, max_length=4000)
    duration_minutes: int = Field(default=30, gt=0, le=1440)
    status: AppointmentStatus = "scheduled"
    scheduled_at: datetime

    @field_validator("scheduled_at")
    @classmethod
    def _utc(cls, value: datetime) -> datetime:
        return ensure_utc(value)  # type: ignore[return-value]


class AppointmentCreate(_AppointmentFields):
    title: str = Field(min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def _title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Routine name is required.")
        return cleaned


class AppointmentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=1, max_length=200)
    doctor_id: UUID | None = None
    facility_id: UUID | None = None
    scheduled_at: datetime | None = None
    duration_minutes: int | None = Field(default=None, gt=0, le=1440)
    location: str | None = Field(default=None, max_length=250)
    notes: str | None = Field(default=None, max_length=4000)
    status: AppointmentStatus | None = None

    @field_validator("title")
    @classmethod
    def _title(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()

    @field_validator("scheduled_at")
    @classmethod
    def _utc(cls, value: datetime | None) -> datetime | None:
        return ensure_utc(value)

    @field_validator("duration_minutes")
    @classmethod
    def _duration(cls, value: int | None) -> int | None:
        if value is None:
            raise ValueError("Duration cannot be empty.")
        return value

    @field_validator("status")
    @classmethod
    def _status(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Status cannot be empty.")
        return value


class AppointmentRead(ORMModel):
    id: UUID
    doctor_id: UUID | None
    facility_id: UUID | None
    title: str
    scheduled_at: datetime
    duration_minutes: int
    location: str | None
    notes: str | None
    status: str
    created_at: datetime
    updated_at: datetime


class _MedicationFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    dosage: str | None = Field(default=None, max_length=120)
    instructions: str | None = Field(default=None, max_length=4000)
    frequency: str | None = Field(default=None, max_length=120)
    start_date: date | None = None
    end_date: date | None = None
    is_active: bool = True

    @model_validator(mode="after")
    def _dates(self) -> _MedicationFields:
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date cannot be before the start date.")
        return self


class MedicationCreate(_MedicationFields):
    name: str = Field(min_length=1, max_length=200)

    @field_validator("name")
    @classmethod
    def _name(cls, value: str) -> str:
        return value.strip()


class MedicationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=200)
    dosage: str | None = Field(default=None, max_length=120)
    instructions: str | None = Field(default=None, max_length=4000)
    frequency: str | None = Field(default=None, max_length=120)
    start_date: date | None = None
    end_date: date | None = None
    is_active: bool | None = None

    @field_validator("name")
    @classmethod
    def _name(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()

    @field_validator("is_active")
    @classmethod
    def _active(cls, value: bool | None) -> bool | None:
        if value is None:
            raise ValueError("This field cannot be empty.")
        return value

    @model_validator(mode="after")
    def _dates(self) -> MedicationUpdate:
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date cannot be before the start date.")
        return self


class MedicationRead(ORMModel):
    id: UUID
    name: str
    dosage: str | None
    instructions: str | None
    frequency: str | None
    start_date: date | None
    end_date: date | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class _HealthRecordFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    description: str | None = Field(default=None, max_length=8000)
    recorded_at: datetime | None = None

    @field_validator("recorded_at")
    @classmethod
    def _utc(cls, value: datetime | None) -> datetime | None:
        return ensure_utc(value)


class HealthRecordCreate(_HealthRecordFields):
    record_type: HealthRecordType
    title: str = Field(min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def _title(cls, value: str) -> str:
        return value.strip()


class HealthRecordUpdate(_HealthRecordFields):
    record_type: HealthRecordType | None = None
    title: str | None = Field(default=None, min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def _title(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()

    @field_validator("record_type")
    @classmethod
    def _type(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Record type cannot be empty.")
        return value


class HealthRecordRead(ORMModel):
    id: UUID
    record_type: str
    title: str
    description: str | None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class _DocumentFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    document_type: DocumentType | None = None
    storage_reference: str | None = Field(default=None, max_length=500)
    issued_on: date | None = None
    notes: str | None = Field(default=None, max_length=4000)


class MedicalDocumentCreate(_DocumentFields):
    title: str = Field(min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def _title(cls, value: str) -> str:
        return value.strip()


class MedicalDocumentUpdate(_DocumentFields):
    title: str | None = Field(default=None, min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def _title(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()


class MedicalDocumentRead(ORMModel):
    id: UUID
    title: str
    document_type: str | None
    storage_reference: str | None
    issued_on: date | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class CareReminderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kind: ReminderKind
    label: str = Field(min_length=1, max_length=200)
    reminder_time: str = Field(min_length=5, max_length=5)
    reminder_date: date | None = None
    frequency: ReminderFrequency = "once"

    @field_validator("label")
    @classmethod
    def _label(cls, value: str) -> str:
        return value.strip()

    @field_validator("reminder_time")
    @classmethod
    def _time(cls, value: str) -> str:
        trimmed = value.strip()
        if not _REMINDER_TIME.fullmatch(trimmed):
            raise ValueError("Enter the time using the 24-hour HH:MM format.")
        return trimmed


class CareReminderUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kind: ReminderKind | None = None
    label: str | None = Field(default=None, min_length=1, max_length=200)
    reminder_time: str | None = Field(default=None, min_length=5, max_length=5)
    reminder_date: date | None = None
    frequency: ReminderFrequency | None = None

    @field_validator("kind")
    @classmethod
    def _kind(cls, value: str | None) -> str | None:
        return reject_explicit_null(value)

    @field_validator("label")
    @classmethod
    def _label(cls, value: str | None) -> str | None:
        return reject_explicit_null(value).strip()

    @field_validator("reminder_time")
    @classmethod
    def _time(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Enter the time using the 24-hour HH:MM format.")
        trimmed = value.strip()
        if not _REMINDER_TIME.fullmatch(trimmed):
            raise ValueError("Enter the time using the 24-hour HH:MM format.")
        return trimmed

    @field_validator("frequency")
    @classmethod
    def _frequency(cls, value: str | None) -> str | None:
        return reject_explicit_null(value)


class CareReminderRead(ORMModel):
    id: UUID
    kind: str
    label: str
    reminder_time: str
    reminder_date: date | None
    frequency: str
    created_at: datetime
    updated_at: datetime


class DailyRoutineCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    scheduled_time: str = Field(pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")
    frequency: Literal["daily", "weekly"] = "daily"
    is_active: bool = True

    @field_validator("title")
    @classmethod
    def _title(cls, value: str) -> str:
        return value.strip()


class DailyRoutineUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    scheduled_time: str | None = Field(default=None, pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")
    frequency: Literal["daily", "weekly"] | None = None
    is_active: bool | None = None


class DailyRoutineRead(ORMModel):
    id: UUID
    title: str
    description: str | None
    scheduled_time: str
    frequency: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class WellnessCheckInCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    mood: Literal["good", "okay", "low"]
    note: str | None = Field(default=None, max_length=1000)


class WellnessCheckInRead(ORMModel):
    id: UUID
    mood: str
    note: str | None
    recorded_at: datetime


class CareEventCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    event_type: Literal["reminder_done", "reminder_skipped", "routine_done"]
    resource_id: UUID
    occurred_at: datetime | None = None
    note: str | None = Field(default=None, max_length=500)


class CareEventRead(ORMModel):
    id: UUID
    event_type: str
    resource_id: UUID
    occurred_at: datetime
    note: str | None


__all__ = [
    "AppointmentCreate",
    "AppointmentRead",
    "AppointmentUpdate",
    "CareReminderCreate",
    "CareReminderRead",
    "CareReminderUpdate",
    "DoctorCreate",
    "DoctorRead",
    "DoctorUpdate",
    "FacilityCreate",
    "FacilityRead",
    "FacilityUpdate",
    "HealthRecordCreate",
    "HealthRecordRead",
    "HealthRecordUpdate",
    "MedicalDocumentCreate",
    "MedicalDocumentRead",
    "MedicalDocumentUpdate",
    "MedicationCreate",
    "MedicationRead",
    "MedicationUpdate",
]
