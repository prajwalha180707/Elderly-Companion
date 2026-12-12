"""Reusable column mixes for the relational schema.

Every table stores UTC timestamps through ``server_default=func.now()`` so the
database, not the application, owns record creation time. ``updated_at`` is
refreshed by SQLAlchemy on every UPDATE of a mapped row.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column


class UUIDPrimaryKeyMixin:
    """UUID primary key generated in Python, usable on PostgreSQL and SQLite."""

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)


class TimestampMixin:
    """Creation and last-update timestamps stored in UTC."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )


class UserOwnedMixin:
    """Adds the owning account to a private record.

    ``ON DELETE CASCADE`` guarantees that deleting an account removes every
    private row that belongs to it. Routes and repositories always filter by
    ``user_id`` so one account can never read another account's data.
    """

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )


__all__ = ["TimestampMixin", "UserOwnedMixin", "UUIDPrimaryKeyMixin"]
