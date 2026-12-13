"""Accessibility and notification preferences for an account."""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Float,
    ForeignKey,
    Integer,
    String,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.models.user import User

#: Colour themes an account can pick. Teal & Sage is the official default.
THEMES = (
    "teal_sage",
    "ocean_blue",
    "warm_sand",
    "forest_green",
    "black_white",
    "lavender_calm",
)

#: SQL snippet listing every accepted theme, kept next to :data:`THEMES`.
THEME_CHECK_SQL = (
    "theme IN ('teal_sage', 'ocean_blue', 'warm_sand', 'forest_green', "
    "'black_white', 'lavender_calm')"
)

#: Percentage bounds for the two adjustable scales.
TEXT_SCALE_MIN, TEXT_SCALE_MAX, TEXT_SCALE_STEP = 80, 150, 5
BRIGHTNESS_MIN, BRIGHTNESS_MAX, BRIGHTNESS_STEP = 50, 100, 5


class UserPreference(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One row per account holding accessibility and notification choices.

    Defaults are application defaults chosen for readability, not personal
    information. A row is created with the account so every user has a stable
    set of preferences to update.
    """

    __tablename__ = "user_preferences"
    __table_args__ = (
        CheckConstraint(
            "text_scale >= 80 AND text_scale <= 150",
            name="text_scale_range",
        ),
        CheckConstraint(
            THEME_CHECK_SQL,
            name="theme_valid",
        ),
        CheckConstraint(
            "brightness >= 50 AND brightness <= 100",
            name="brightness_range",
        ),
        CheckConstraint(
            "speech_speed >= 0.5 AND speech_speed <= 2.0",
            name="speech_speed_range",
        ),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    text_scale: Mapped[int] = mapped_column(
        Integer, nullable=False, default=100, server_default=text("100")
    )
    theme: Mapped[str] = mapped_column(
        String(20), nullable=False, default="teal_sage", server_default=text("'teal_sage'")
    )
    brightness: Mapped[int] = mapped_column(
        Integer, nullable=False, default=100, server_default=text("100")
    )
    high_contrast: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    read_aloud: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    speech_speed: Mapped[float] = mapped_column(
        Float, nullable=False, default=1.0, server_default=text("1.0")
    )
    simplified_navigation: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    notification_reminders: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    notification_family: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )

    user: Mapped[User] = relationship(back_populates="preferences")

    def __repr__(self) -> str:  # pragma: no cover - debugging aid only
        return f"UserPreference(user_id={self.user_id!r})"


__all__ = [
    "BRIGHTNESS_MAX",
    "BRIGHTNESS_MIN",
    "BRIGHTNESS_STEP",
    "TEXT_SCALE_MAX",
    "TEXT_SCALE_MIN",
    "TEXT_SCALE_STEP",
    "THEMES",
    "UserPreference",
]
