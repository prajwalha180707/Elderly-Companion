"""Family Companion: contacts, invitations, sharing consent and emergencies.

Sharing is denied unless an explicit permission row says otherwise, and the
permission rows default to ``is_granted = false``. Consent changes are recorded
as append-only events so a revoked permission leaves an audit trail.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship as orm_relationship

from app.db.base import Base
from app.db.mixins import TimestampMixin, UserOwnedMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.models.user import User

SHARING_PERMISSIONS = ("reminders", "wellness", "requests", "care", "profile")
INVITATION_STATUSES = ("pending", "accepted", "declined", "revoked", "expired")


class FamilyContact(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A family member or trusted person known to the account owner."""

    __tablename__ = "family_contacts"
    __table_args__ = (
        UniqueConstraint("user_id", "phone", name="uq_family_contacts_user_phone"),
        Index("ix_family_contacts_user_id_is_trusted", "user_id", "is_trusted"),
    )

    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    relationship: Mapped[str | None] = mapped_column(String(80), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    email: Mapped[str | None] = mapped_column(String(320), nullable=True)
    is_trusted: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped[User] = orm_relationship(back_populates="family_contacts")
    permissions: Mapped[list[SharingPermission]] = orm_relationship(
        back_populates="contact", cascade="all, delete-orphan", passive_deletes=True
    )
    invitations: Mapped[list[FamilyInvitation]] = orm_relationship(back_populates="contact")


class FamilyInvitation(UUIDPrimaryKeyMixin, Base):
    """An invitation for a family member to join. Delivery is not implemented."""

    __tablename__ = "family_invitations"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'accepted', 'declined', 'revoked', 'expired')",
            name="status_valid",
        ),
        Index("ix_family_invitations_user_id_status", "user_id", "status"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    accepted_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    contact_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("family_contacts.id", ondelete="SET NULL"), nullable=True, index=True
    )
    invited_email: Mapped[str] = mapped_column(String(320), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="pending", server_default=text("'pending'")
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    user: Mapped[User] = orm_relationship(back_populates="family_invitations", foreign_keys=[user_id])
    accepted_by: Mapped[User | None] = orm_relationship(foreign_keys=[accepted_by_user_id])
    contact: Mapped[FamilyContact | None] = orm_relationship(back_populates="invitations")


class SharingPermission(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """One explicit sharing decision for one contact and one data category."""

    __tablename__ = "sharing_permissions"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "contact_id", "permission", name="uq_sharing_permissions_user_contact_kind"
        ),
        CheckConstraint(
            "permission IN ('reminders', 'wellness', 'requests', 'care', 'profile')",
            name="permission_valid",
        ),
    )

    contact_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("family_contacts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    permission: Mapped[str] = mapped_column(String(20), nullable=False)
    is_granted: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    granted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped[User] = orm_relationship(back_populates="sharing_permissions")
    contact: Mapped[FamilyContact] = orm_relationship(back_populates="permissions")


class ConsentRecord(UUIDPrimaryKeyMixin, Base):
    """An append-only record of a consent decision.

    Rows are never updated or deleted through the API. Revoking consent adds a
    new event and clears the matching permission.
    """

    __tablename__ = "consent_records"
    __table_args__ = (
        CheckConstraint(
            "consent_type IN ('reminders', 'wellness', 'requests', 'care', 'profile')",
            name="consent_type_valid",
        ),
        Index("ix_consent_records_user_id_recorded_at", "user_id", "recorded_at"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    contact_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("family_contacts.id", ondelete="SET NULL"), nullable=True, index=True
    )
    consent_type: Mapped[str] = mapped_column(String(20), nullable=False)
    is_granted: Mapped[bool] = mapped_column(Boolean, nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    user: Mapped[User] = orm_relationship(back_populates="consent_records")
    contact: Mapped[FamilyContact | None] = orm_relationship()


class AssistanceRequest(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """An account owner's request for help from an explicitly authorized family member."""

    __tablename__ = "assistance_requests"
    __table_args__ = (
        CheckConstraint("status IN ('open', 'accepted', 'resolved', 'cancelled')", name="status_valid"),
        Index("ix_assistance_requests_user_id_created_at", "user_id", "created_at"),
    )

    title: Mapped[str] = mapped_column(String(160), nullable=False)
    details: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="open", server_default=text("'open'"))
    responded_by_user_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class EmergencyContact(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A person to call in an emergency, with a display priority."""

    __tablename__ = "emergency_contacts"
    __table_args__ = (
        UniqueConstraint("user_id", "phone", name="uq_emergency_contacts_user_phone"),
        CheckConstraint("priority > 0 AND priority <= 10", name="priority_range"),
        Index("ix_emergency_contacts_user_id_priority", "user_id", "priority"),
    )

    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    relationship: Mapped[str | None] = mapped_column(String(80), nullable=True)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    priority: Mapped[int] = mapped_column(
        Integer, nullable=False, default=1, server_default=text("1")
    )

    user: Mapped[User] = orm_relationship(back_populates="emergency_contacts")


__all__ = [
    "ConsentRecord",
    "AssistanceRequest",
    "EmergencyContact",
    "FamilyContact",
    "FamilyInvitation",
    "INVITATION_STATUSES",
    "SHARING_PERMISSIONS",
    "SharingPermission",
]
