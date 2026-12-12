"""Elderly Care records: doctors, facilities, appointments and health data.

Every row belongs to exactly one account. No doctor, hospital, appointment or
medication is created automatically: the user (or a verified future
integration) must enter it. Medical document rows hold metadata only; file
bytes and credentials are never stored here.
"""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.mixins import TimestampMixin, UserOwnedMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.models.user import User

APPOINTMENT_STATUSES = ("scheduled", "completed", "cancelled", "missed")
FACILITY_TYPES = ("hospital", "clinic", "pharmacy", "laboratory", "other")
DOCUMENT_TYPES = ("prescription", "report", "scan", "insurance", "other")
HEALTH_RECORD_TYPES = ("condition", "allergy", "vital", "note", "immunisation")
REMINDER_KINDS = ("medicine", "appointment", "checkup")
REMINDER_FREQUENCIES = ("once", "daily")


class Doctor(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A doctor the user has chosen to record."""

    __tablename__ = "doctors"
    __table_args__ = (Index("ix_doctors_user_id_full_name", "user_id", "full_name"),)

    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    speciality: Mapped[str | None] = mapped_column(String(120), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    email: Mapped[str | None] = mapped_column(String(320), nullable=True)
    clinic_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped[User] = relationship(back_populates="doctors")
    appointments: Mapped[list[Appointment]] = relationship(back_populates="doctor")


class HealthcareFacility(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A hospital, clinic, pharmacy or laboratory saved by the user."""

    __tablename__ = "healthcare_facilities"
    __table_args__ = (
        CheckConstraint(
            "facility_type IS NULL OR facility_type IN "
            "('hospital', 'clinic', 'pharmacy', 'laboratory', 'other')",
            name="facility_type_valid",
        ),
        Index("ix_healthcare_facilities_user_id_name", "user_id", "name"),
    )

    name: Mapped[str] = mapped_column(String(200), nullable=False)
    facility_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped[User] = relationship(back_populates="healthcare_facilities")
    appointments: Mapped[list[Appointment]] = relationship(back_populates="facility")


class Appointment(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A user-entered appointment reminder."""

    __tablename__ = "appointments"
    __table_args__ = (
        CheckConstraint(
            "status IN ('scheduled', 'completed', 'cancelled', 'missed')",
            name="status_valid",
        ),
        CheckConstraint("duration_minutes > 0 AND duration_minutes <= 1440", name="duration_range"),
        Index("ix_appointments_user_id_scheduled_at", "user_id", "scheduled_at"),
    )

    doctor_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("doctors.id", ondelete="SET NULL"), nullable=True, index=True
    )
    facility_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("healthcare_facilities.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(
        Integer, nullable=False, default=30, server_default=text("30")
    )
    location: Mapped[str | None] = mapped_column(String(250), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="scheduled", server_default=text("'scheduled'")
    )

    user: Mapped[User] = relationship(back_populates="appointments")
    doctor: Mapped[Doctor | None] = relationship(back_populates="appointments")
    facility: Mapped[HealthcareFacility | None] = relationship(back_populates="appointments")


class Medication(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A medicine the user records for reminders. No prescription is issued."""

    __tablename__ = "medications"
    __table_args__ = (
        CheckConstraint(
            "end_date IS NULL OR start_date IS NULL OR end_date >= start_date",
            name="date_range_valid",
        ),
        Index("ix_medications_user_id_is_active", "user_id", "is_active"),
    )

    name: Mapped[str] = mapped_column(String(200), nullable=False)
    dosage: Mapped[str | None] = mapped_column(String(120), nullable=True)
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    frequency: Mapped[str | None] = mapped_column(String(120), nullable=True)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )

    user: Mapped[User] = relationship(back_populates="medications")


class HealthRecord(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A user-entered health note such as an allergy or a recorded vital."""

    __tablename__ = "health_records"
    __table_args__ = (
        CheckConstraint(
            "record_type IN ('condition', 'allergy', 'vital', 'note', 'immunisation')",
            name="record_type_valid",
        ),
        Index("ix_health_records_user_id_recorded_at", "user_id", "recorded_at"),
    )

    record_type: Mapped[str] = mapped_column(String(30), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    user: Mapped[User] = relationship(back_populates="health_records")


class MedicalDocument(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """Metadata for a medical document held in an external storage service."""

    __tablename__ = "medical_documents"
    __table_args__ = (
        CheckConstraint(
            "document_type IS NULL OR document_type IN "
            "('prescription', 'report', 'scan', 'insurance', 'other')",
            name="document_type_valid",
        ),
        Index("ix_medical_documents_user_id_issued_on", "user_id", "issued_on"),
    )

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    document_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    storage_reference: Mapped[str | None] = mapped_column(String(500), nullable=True)
    issued_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped[User] = relationship(back_populates="medical_documents")


class CareReminder(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A user-scheduled reminder for a medicine, appointment or check-up.

    The reminder name, date and time are chosen by the user; the platform never
    invents a medicine schedule. Notification delivery stays on the device.
    """

    __tablename__ = "care_reminders"
    __table_args__ = (
        CheckConstraint(
            "kind IN ('medicine', 'appointment', 'checkup')",
            name="kind_valid",
        ),
        CheckConstraint(
            "frequency IN ('once', 'daily')",
            name="frequency_valid",
        ),
        Index("ix_care_reminders_user_id_reminder_date", "user_id", "reminder_date"),
    )

    kind: Mapped[str] = mapped_column(String(20), nullable=False)
    label: Mapped[str] = mapped_column(String(200), nullable=False)
    reminder_time: Mapped[str] = mapped_column(String(5), nullable=False)
    reminder_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    frequency: Mapped[str] = mapped_column(
        String(10), nullable=False, default="once", server_default=text("'once'")
    )

    user: Mapped[User] = relationship(back_populates="care_reminders")


class DailyRoutine(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A user-defined recurring routine; completion is recorded separately."""

    __tablename__ = "daily_routines"
    __table_args__ = (
        CheckConstraint("frequency IN ('daily', 'weekly')", name="frequency_valid"),
        Index("ix_daily_routines_user_id_is_active", "user_id", "is_active"),
    )

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    scheduled_time: Mapped[str] = mapped_column(String(5), nullable=False)
    frequency: Mapped[str] = mapped_column(String(10), nullable=False, server_default=text("'daily'"))
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default=text("true"))
    user: Mapped[User] = relationship()


class CareEvent(UUIDPrimaryKeyMixin, Base):
    """User-recorded reminder outcome or routine completion; never delivery proof."""

    __tablename__ = "care_events"
    __table_args__ = (
        CheckConstraint("event_type IN ('reminder_done', 'reminder_skipped', 'routine_done')", name="event_type_valid"),
        Index("ix_care_events_user_id_occurred_at", "user_id", "occurred_at"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    event_type: Mapped[str] = mapped_column(String(24), nullable=False)
    resource_id: Mapped[uuid.UUID] = mapped_column(Uuid, nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))
    note: Mapped[str | None] = mapped_column(String(500), nullable=True)


class WellnessCheckIn(UUIDPrimaryKeyMixin, UserOwnedMixin, Base):
    """Non-diagnostic self-reported daily wellbeing check-in."""

    __tablename__ = "wellness_check_ins"
    __table_args__ = (
        CheckConstraint("mood IN ('good', 'okay', 'low')", name="mood_valid"),
        Index("ix_wellness_check_ins_user_id_recorded_at", "user_id", "recorded_at"),
    )

    mood: Mapped[str] = mapped_column(String(8), nullable=False)
    note: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))

    user: Mapped[User] = relationship()


__all__ = [
    "APPOINTMENT_STATUSES",
    "DOCUMENT_TYPES",
    "FACILITY_TYPES",
    "HEALTH_RECORD_TYPES",
    "REMINDER_FREQUENCIES",
    "REMINDER_KINDS",
    "Appointment",
    "CareReminder",
    "Doctor",
    "HealthRecord",
    "HealthcareFacility",
    "MedicalDocument",
    "Medication",
]
