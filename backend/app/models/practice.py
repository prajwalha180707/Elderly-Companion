"""Practice Zone simulations and per-user attempts.

Simulations are fictional training scenarios. Attempt rows record only which
scenario was practised and its progress; real bookings, payments, uploads and
one-time codes are never stored.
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
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.mixins import TimestampMixin, UserOwnedMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.models.user import User


class PracticeSimulation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A fictional training scenario such as a practice UPI payment."""

    __tablename__ = "practice_simulations"
    __table_args__ = (
        CheckConstraint(
            "difficulty IS NULL OR difficulty IN ('easy', 'medium', 'advanced')",
            name="difficulty_valid",
        ),
        Index("ix_practice_simulations_category", "category"),
    )

    slug: Mapped[str] = mapped_column(String(120), nullable=False, unique=True, index=True)
    category: Mapped[str] = mapped_column(String(60), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    difficulty: Mapped[str | None] = mapped_column(String(20), nullable=True)
    is_published: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    sort_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )


class PracticeAttempt(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """One user's progress through a simulation. No payment data is stored."""

    __tablename__ = "practice_attempts"
    __table_args__ = (
        CheckConstraint(
            "status IN ('in_progress', 'completed', 'abandoned')",
            name="status_valid",
        ),
        CheckConstraint(
            "mode IN ('guided', 'independent')",
            name="mode_valid",
        ),
        CheckConstraint("score IS NULL OR (score >= 0 AND score <= 100)", name="score_range"),
        Index("ix_practice_attempts_user_id_started_at", "user_id", "started_at"),
    )

    simulation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("practice_simulations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    mode: Mapped[str] = mapped_column(
        String(20), nullable=False, default="guided", server_default=text("'guided'")
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="in_progress", server_default=text("'in_progress'")
    )
    score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped[User] = relationship(back_populates="practice_attempts")
    simulation: Mapped[PracticeSimulation] = relationship()


__all__ = ["PracticeAttempt", "PracticeSimulation"]
