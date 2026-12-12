"""Account profile: personal details kept separate from credentials."""

from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Date, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.models.user import User

GENDERS = ("female", "male", "other", "prefer_not_to_say")


class UserProfile(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Optional personal details for an account.

    ``date_of_birth`` is the authoritative value; age is never stored, it is
    derived so it can never drift out of step with the birth date. Every field
    except the owner is nullable because nothing is invented for a new account.
    """

    __tablename__ = "user_profiles"
    __table_args__ = (
        CheckConstraint(
            "gender IS NULL OR gender IN "
            "('female', 'male', 'other', 'prefer_not_to_say')",
            name="gender_valid",
        ),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    gender: Mapped[str | None] = mapped_column(String(20), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)

    user: Mapped[User] = relationship(back_populates="profile")

    @property
    def age(self) -> int | None:
        """Age in completed years, derived from :attr:`date_of_birth`."""
        if self.date_of_birth is None:
            return None
        today = date.today()
        born = self.date_of_birth
        return today.year - born.year - ((today.month, today.day) < (born.month, born.day))

    def __repr__(self) -> str:  # pragma: no cover - debugging aid only
        return f"UserProfile(user_id={self.user_id!r})"


__all__ = ["GENDERS", "UserProfile"]
