"""Digital Services directory and user-owned saved services and applications.

Directory rows are curated and verified by the product team; nothing is seeded.
User application rows are drafts only until a real external integration
confirms a submission, which this milestone does not implement.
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
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.mixins import TimestampMixin, UserOwnedMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.models.user import User

APPLICATION_STATUSES = ("draft", "submitted", "in_review", "approved", "rejected", "cancelled")


class ServiceCategory(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Directory category such as government, banking or travel."""

    __tablename__ = "service_categories"

    slug: Mapped[str] = mapped_column(String(80), nullable=False, unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )

    services: Mapped[list[Service]] = relationship(back_populates="category")
    translations: Mapped[list[ServiceCategoryTranslation]] = relationship(
        back_populates="category", cascade="all, delete-orphan", passive_deletes=True
    )


class Service(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A verified external service with an official link."""

    __tablename__ = "services"
    __table_args__ = (
        CheckConstraint("official_url LIKE 'https://%'", name="official_url_https"),
        Index("ix_services_category_id_is_active", "category_id", "is_active"),
    )

    category_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("service_categories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    slug: Mapped[str] = mapped_column(String(120), nullable=False, unique=True, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    provider: Mapped[str | None] = mapped_column(String(200), nullable=True)
    official_url: Mapped[str] = mapped_column(String(500), nullable=False)
    is_verified: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )

    category: Mapped[ServiceCategory] = relationship(back_populates="services")
    translations: Mapped[list[ServiceTranslation]] = relationship(
        back_populates="service", cascade="all, delete-orphan", passive_deletes=True
    )


class ServiceCategoryTranslation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "service_category_translations"
    __table_args__ = (
        UniqueConstraint("category_id", "locale", name="uq_service_category_translation_locale"),
        CheckConstraint("locale IN ('en', 'hi', 'kn')", name="locale_supported"),
    )

    category_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("service_categories.id", ondelete="CASCADE"), nullable=False)
    locale: Mapped[str] = mapped_column(String(5), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[ServiceCategory] = relationship(back_populates="translations")


class ServiceTranslation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "service_translations"
    __table_args__ = (
        UniqueConstraint("service_id", "locale", name="uq_service_translation_locale"),
        CheckConstraint("locale IN ('en', 'hi', 'kn')", name="locale_supported"),
    )

    service_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("services.id", ondelete="CASCADE"), nullable=False)
    locale: Mapped[str] = mapped_column(String(5), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    provider: Mapped[str | None] = mapped_column(String(200), nullable=True)
    service: Mapped[Service] = relationship(back_populates="translations")


class SavedService(UUIDPrimaryKeyMixin, Base):
    """A service bookmarked by one account."""

    __tablename__ = "saved_services"
    __table_args__ = (
        UniqueConstraint("user_id", "service_id", name="uq_saved_services_user_service"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    service_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("services.id", ondelete="CASCADE"), nullable=False, index=True
    )
    saved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    user: Mapped[User] = relationship(back_populates="saved_services")
    service: Mapped[Service] = relationship()


class ServiceApplication(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A user's record of an application made on an external service.

    The API only allows ``draft`` and ``cancelled`` statuses until a verified
    integration can confirm submission. ``submitted_at`` stays NULL until then.
    """

    __tablename__ = "service_applications"
    __table_args__ = (
        CheckConstraint(
            "status IN ('draft', 'submitted', 'in_review', 'approved', 'rejected', 'cancelled')",
            name="status_valid",
        ),
        Index("ix_service_applications_user_id_status", "user_id", "status"),
    )

    service_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("services.id", ondelete="SET NULL"), nullable=True, index=True
    )
    reference_number: Mapped[str | None] = mapped_column(String(120), nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="draft", server_default=text("'draft'")
    )
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped[User] = relationship(back_populates="service_applications")
    service: Mapped[Service | None] = relationship()


__all__ = ["APPLICATION_STATUSES", "SavedService", "Service", "ServiceApplication", "ServiceCategory", "ServiceCategoryTranslation", "ServiceTranslation"]
