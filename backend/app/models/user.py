"""User account model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Index, String, Uuid, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.models.auth_session import AuthSession
    from app.models.care import (
        Appointment,
        CareReminder,
        Doctor,
        HealthRecord,
        HealthcareFacility,
        MedicalDocument,
        Medication,
    )
    from app.models.conversations import Conversation
    from app.models.family import (
        ConsentRecord,
        EmergencyContact,
        FamilyContact,
        FamilyInvitation,
        SharingPermission,
    )
    from app.models.learning import CourseEnrolment, LessonProgress
    from app.models.practice import PracticeAttempt
    from app.models.preferences import UserPreference
    from app.models.profile import UserProfile
    from app.models.services import SavedService, ServiceApplication


class User(Base):
    """A registered Elderly Companion account.

    Only a one-way Argon2 hash of the password is stored; there is no plain
    password column. Emails are stored lowercased by the service/repository
    layer and protected by a unique index, which also makes login lookup
    case-insensitive.

    Personal details live in :class:`~app.models.profile.UserProfile` and
    accessibility choices in :class:`~app.models.preferences.UserPreference`.
    Every private collection below cascades when the account is deleted.
    """

    __tablename__ = "users"
    __table_args__ = (
        Index("ix_users_email", "email", unique=True),
        Index("ix_users_is_active", "is_active"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(320), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    preferred_language: Mapped[str] = mapped_column(
        String(5), nullable=False, default="en", server_default=text("'en'")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    is_admin: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    profile: Mapped[UserProfile | None] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan", passive_deletes=True
    )
    preferences: Mapped[UserPreference | None] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan", passive_deletes=True
    )
    auth_sessions: Mapped[list[AuthSession]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    conversations: Mapped[list[Conversation]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    course_enrolments: Mapped[list[CourseEnrolment]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    lesson_progress: Mapped[list[LessonProgress]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    practice_attempts: Mapped[list[PracticeAttempt]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    doctors: Mapped[list[Doctor]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    healthcare_facilities: Mapped[list[HealthcareFacility]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    appointments: Mapped[list[Appointment]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    medications: Mapped[list[Medication]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    health_records: Mapped[list[HealthRecord]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    medical_documents: Mapped[list[MedicalDocument]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    care_reminders: Mapped[list[CareReminder]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    saved_services: Mapped[list[SavedService]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    service_applications: Mapped[list[ServiceApplication]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    family_contacts: Mapped[list[FamilyContact]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    family_invitations: Mapped[list[FamilyInvitation]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True,
        foreign_keys="FamilyInvitation.user_id",
    )
    sharing_permissions: Mapped[list[SharingPermission]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    consent_records: Mapped[list[ConsentRecord]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    emergency_contacts: Mapped[list[EmergencyContact]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )

    def __repr__(self) -> str:  # pragma: no cover - debugging aid only
        return f"User(id={self.id!r}, email={self.email!r})"
