"""Digital Learning and Practice Zone services."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.core.exceptions import AppError
from app.models.learning import (
    Course,
    CourseEnrolment,
    LearningCategory,
    Lesson,
    LessonProgress,
)
from app.models.practice import PracticeAttempt, PracticeSimulation
from app.services.owned import OwnedService

_NUMBERED_STEP = re.compile(r"^\s*(\d+)\.\s*(.+?)\s*$")


def extract_lesson_steps(content: str) -> list[str]:
    """Read authored numbered steps without changing the saved lesson text."""
    steps: list[str] = []
    for line in content.splitlines():
        match = _NUMBERED_STEP.match(line)
        if match and int(match.group(1)) == len(steps) + 1:
            steps.append(match.group(2).strip())
        elif steps:
            break
    return steps


class CourseEnrolmentService(OwnedService[CourseEnrolment]):
    model = CourseEnrolment

    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        course = self.session.get(Course, values.get("course_id"))
        if course is None or not course.is_published:
            raise AppError(
                "This course is not available.",
                code="invalid_reference",
                status_code=422,
            )

    def validate_update(
        self, user_id: UUID, record: CourseEnrolment, values: dict[str, Any]
    ) -> None:
        status = values.get("status")
        if status == "completed":
            values["completed_at"] = datetime.now(tz=timezone.utc)
        elif status in {"active", "paused"}:
            values["completed_at"] = None


class LessonProgressService(OwnedService[LessonProgress]):
    model = LessonProgress

    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        lesson = self.session.get(Lesson, values.get("lesson_id"))
        if lesson is None or not lesson.is_published or not lesson.course.is_published:
            raise AppError(
                "This lesson is not available.",
                code="invalid_reference",
                status_code=422,
            )
        if values.get("is_completed"):
            values["completed_at"] = datetime.now(tz=timezone.utc)

    def validate_update(
        self, user_id: UUID, record: LessonProgress, values: dict[str, Any]
    ) -> None:
        if "is_completed" in values:
            values["completed_at"] = (
                datetime.now(tz=timezone.utc) if values["is_completed"] else None
            )


class PracticeAttemptService(OwnedService[PracticeAttempt]):
    model = PracticeAttempt
    order_by = "started_at"

    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        simulation = self.session.get(PracticeSimulation, values.get("simulation_id"))
        if simulation is None or not simulation.is_published:
            raise AppError(
                "This practice scenario is not available.",
                code="invalid_reference",
                status_code=422,
            )

    def validate_update(
        self, user_id: UUID, record: PracticeAttempt, values: dict[str, Any]
    ) -> None:
        if values.get("status") == "completed":
            values["completed_at"] = datetime.now(tz=timezone.utc)
        elif values.get("status") == "in_progress":
            values["completed_at"] = None


class LearningCatalogService:
    """Read-only access to published learning content."""

    def __init__(self, session) -> None:
        self._session = session

    def published_categories(self) -> list[LearningCategory]:
        query = (
            select(LearningCategory)
            .options(selectinload(LearningCategory.translations))
            .where(LearningCategory.is_active.is_(True))
            .order_by(LearningCategory.sort_order.asc())
            .limit(200)
        )
        return list(self._session.scalars(query).all())

    def published_category_counts(self) -> dict[UUID, tuple[int, int]]:
        course_counts = dict(
            self._session.execute(
                select(Course.category_id, func.count(Course.id))
                .where(Course.is_published.is_(True))
                .group_by(Course.category_id)
            ).all()
        )
        lesson_counts = dict(
            self._session.execute(
                select(Course.category_id, func.count(Lesson.id))
                .join(Lesson, Lesson.course_id == Course.id)
                .where(Course.is_published.is_(True), Lesson.is_published.is_(True))
                .group_by(Course.category_id)
            ).all()
        )
        category_ids = course_counts.keys() | lesson_counts.keys()
        return {
            category_id: (
                int(course_counts.get(category_id, 0)),
                int(lesson_counts.get(category_id, 0)),
            )
            for category_id in category_ids
        }

    def published_courses(self, category_id: UUID | None = None) -> list[Course]:
        query = (
            select(Course)
            .options(selectinload(Course.translations))
            .where(Course.is_published.is_(True))
        )
        if category_id is not None:
            query = query.where(Course.category_id == category_id)
        return list(self._session.scalars(query.order_by(Course.sort_order.asc())).all())

    def published_lessons(self, course_id: UUID) -> list[Lesson]:
        query = (
            select(Lesson)
            .options(selectinload(Lesson.translations))
            .join(Course, Course.id == Lesson.course_id)
            .where(
                Lesson.course_id == course_id,
                Lesson.is_published.is_(True),
                Course.is_published.is_(True),
            )
            .order_by(Lesson.sort_order.asc())
        )
        return list(self._session.scalars(query).all())

    def published_simulations(self) -> list[PracticeSimulation]:
        return list(
            self._session.scalars(
                select(PracticeSimulation)
                .where(PracticeSimulation.is_published.is_(True))
                .order_by(PracticeSimulation.sort_order.asc())
            ).all()
        )


def localize_catalogue_record(
    entity: LearningCategory | Course | Lesson,
    locale: str,
    text_fields: tuple[str, ...],
) -> dict[str, object]:
    """Resolve requested-language text, then English, then canonical fields.

    ``resolved_locale`` is null for canonical-field fallback, so clients never
    display canonical content as if it were a translated English response.
    """
    translations = {translation.locale: translation for translation in entity.translations}
    translation = translations.get(locale) or translations.get("en")
    resolved_locale = translation.locale if translation is not None else None
    result = {
        field: getattr(translation, field) if translation is not None else getattr(entity, field)
        for field in text_fields
    }
    result.update(
        requested_locale=locale,
        resolved_locale=resolved_locale,
        is_fallback=resolved_locale != locale,
    )
    return result


__all__ = [
    "CourseEnrolmentService",
    "extract_lesson_steps",
    "LearningCatalogService",
    "localize_catalogue_record",
    "LessonProgressService",
    "PracticeAttemptService",
]
