"""Digital Learning catalogue and per-user progress.

Catalogue rows (categories, courses, lessons) are public content authored by
the product team. They are not seeded with demonstration data. Progress rows
are private and always filtered by ``user_id``.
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


class LearningCategory(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Top-level grouping such as smartphone basics or digital banking."""

    __tablename__ = "learning_categories"

    slug: Mapped[str] = mapped_column(String(80), nullable=False, unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )

    courses: Mapped[list[Course]] = relationship(back_populates="category")
    translations: Mapped[list[CategoryTranslation]] = relationship(
        back_populates="category", cascade="all, delete-orphan", passive_deletes=True
    )


class Course(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A published or draft course inside a category."""

    __tablename__ = "courses"
    __table_args__ = (
        CheckConstraint(
            "level IS NULL OR level IN ('beginner', 'intermediate', 'advanced')",
            name="level_valid",
        ),
        UniqueConstraint("category_id", "sort_order", name="uq_courses_category_sort"),
    )

    category_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("learning_categories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    slug: Mapped[str] = mapped_column(String(120), nullable=False, unique=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    level: Mapped[str | None] = mapped_column(String(20), nullable=True)
    is_published: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    sort_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )

    category: Mapped[LearningCategory] = relationship(back_populates="courses")
    lessons: Mapped[list[Lesson]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Lesson.sort_order",
    )
    translations: Mapped[list[CourseTranslation]] = relationship(
        back_populates="course", cascade="all, delete-orphan", passive_deletes=True
    )


class Lesson(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One lesson inside a course."""

    __tablename__ = "lessons"
    __table_args__ = (
        UniqueConstraint("course_id", "slug", name="uq_lessons_course_slug"),
        UniqueConstraint("course_id", "sort_order", name="uq_lessons_course_sort"),
        CheckConstraint("estimated_minutes > 0", name="estimated_minutes_positive"),
    )

    course_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("courses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    slug: Mapped[str] = mapped_column(String(120), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    estimated_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_published: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )

    course: Mapped[Course] = relationship(back_populates="lessons")
    translations: Mapped[list[LessonTranslation]] = relationship(
        back_populates="lesson", cascade="all, delete-orphan", passive_deletes=True
    )


class CategoryTranslation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Localized display text for a canonical learning category."""

    __tablename__ = "learning_category_translations"
    __table_args__ = (
        UniqueConstraint("category_id", "locale", name="uq_learning_category_translation_locale"),
        CheckConstraint("locale IN ('en', 'hi', 'kn')", name="locale_supported"),
    )

    category_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("learning_categories.id", ondelete="CASCADE"), nullable=False
    )
    locale: Mapped[str] = mapped_column(String(5), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[LearningCategory] = relationship(back_populates="translations")


class CourseTranslation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Localized display text for a canonical course."""

    __tablename__ = "course_translations"
    __table_args__ = (
        UniqueConstraint("course_id", "locale", name="uq_course_translation_locale"),
        CheckConstraint("locale IN ('en', 'hi', 'kn')", name="locale_supported"),
    )

    course_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False
    )
    locale: Mapped[str] = mapped_column(String(5), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    course: Mapped[Course] = relationship(back_populates="translations")


class LessonTranslation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Localized lesson text; sequencing and course ownership stay canonical."""

    __tablename__ = "lesson_translations"
    __table_args__ = (
        UniqueConstraint("lesson_id", "locale", name="uq_lesson_translation_locale"),
        CheckConstraint("locale IN ('en', 'hi', 'kn')", name="locale_supported"),
    )

    lesson_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False
    )
    locale: Mapped[str] = mapped_column(String(5), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    lesson: Mapped[Lesson] = relationship(back_populates="translations")


class CourseEnrolment(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """A user's enrolment in a course. Unique per user and course."""

    __tablename__ = "course_enrolments"
    __table_args__ = (
        UniqueConstraint("user_id", "course_id", name="uq_course_enrolments_user_course"),
        CheckConstraint(
            "status IN ('active', 'completed', 'paused')",
            name="status_valid",
        ),
        Index("ix_course_enrolments_user_id_status", "user_id", "status"),
    )

    course_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("courses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="active", server_default=text("'active'")
    )
    enrolled_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    last_accessed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped[User] = relationship(back_populates="course_enrolments")
    course: Mapped[Course] = relationship()


class LessonProgress(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """Completion state for one lesson. Unique per user and lesson."""

    __tablename__ = "lesson_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "lesson_id", name="uq_lesson_progress_user_lesson"),
        Index("ix_lesson_progress_user_id_is_completed", "user_id", "is_completed"),
    )

    lesson_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("lessons.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    is_completed: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_viewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    user: Mapped[User] = relationship(back_populates="lesson_progress")
    lesson: Mapped[Lesson] = relationship()


__all__ = [
    "Course",
    "CourseEnrolment",
    "CategoryTranslation",
    "CourseTranslation",
    "LearningCategory",
    "Lesson",
    "LessonProgress",
    "LessonTranslation",
]
