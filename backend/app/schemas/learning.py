"""Digital Learning and Practice Zone schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import ORMModel, ensure_utc, reject_explicit_null

EnrolmentStatus = Literal["active", "completed", "paused"]
PracticeMode = Literal["guided", "independent"]
AttemptStatus = Literal["in_progress", "completed", "abandoned"]
LearningLocale = Literal["en", "hi", "kn"]


class LearningCategoryRead(ORMModel):
    id: UUID
    slug: str
    title: str
    description: str | None
    sort_order: int
    course_count: int = Field(default=0, ge=0)
    lesson_count: int = Field(default=0, ge=0)
    requested_locale: LearningLocale
    resolved_locale: LearningLocale | None
    is_fallback: bool


class CourseRead(ORMModel):
    id: UUID
    category_id: UUID
    slug: str
    title: str
    description: str | None
    level: str | None
    is_published: bool
    sort_order: int
    requested_locale: LearningLocale
    resolved_locale: LearningLocale | None
    is_fallback: bool


class LessonRead(ORMModel):
    id: UUID
    course_id: UUID
    slug: str
    title: str
    summary: str | None
    content: str
    steps: list[str]
    estimated_minutes: int
    sort_order: int
    is_published: bool
    requested_locale: LearningLocale
    resolved_locale: LearningLocale | None
    is_fallback: bool


class LearningResourceRead(BaseModel):
    name: str
    kind: Literal["application", "website"]
    icon: str
    description: str
    app_url: str | None
    website_url: str | None
    play_store_url: str | None
    android_package: str | None


class CourseEnrolmentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: UUID


class CourseEnrolmentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: EnrolmentStatus

    @field_validator("status")
    @classmethod
    def _status(cls, value: str | None) -> str:
        return reject_explicit_null(value)


class CourseEnrolmentRead(ORMModel):
    id: UUID
    course_id: UUID
    status: str
    enrolled_at: datetime
    last_accessed_at: datetime | None
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class LessonProgressCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lesson_id: UUID
    is_completed: bool = False
    last_viewed_at: datetime | None = None

    @field_validator("last_viewed_at")
    @classmethod
    def _utc(cls, value: datetime | None) -> datetime | None:
        return ensure_utc(value)


class LessonProgressUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_completed: bool | None = None
    last_viewed_at: datetime | None = None

    @field_validator("is_completed")
    @classmethod
    def _completed(cls, value: bool | None) -> bool | None:
        if value is None:
            raise ValueError("Completion cannot be empty.")
        return value

    @field_validator("last_viewed_at")
    @classmethod
    def _utc(cls, value: datetime | None) -> datetime | None:
        return ensure_utc(value)


class LessonProgressRead(ORMModel):
    id: UUID
    lesson_id: UUID
    is_completed: bool
    completed_at: datetime | None
    last_viewed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class PracticeSimulationRead(ORMModel):
    id: UUID
    slug: str
    category: str
    title: str
    description: str | None
    difficulty: str | None
    is_published: bool
    sort_order: int


class PracticeAttemptCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    simulation_id: UUID
    mode: PracticeMode = "guided"


class PracticeAttemptUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    mode: PracticeMode | None = None
    status: AttemptStatus | None = None
    score: int | None = Field(default=None, ge=0, le=100)

    @field_validator("mode")
    @classmethod
    def _mode(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Mode cannot be empty.")
        return value

    @field_validator("status")
    @classmethod
    def _status(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Status cannot be empty.")
        return value


class PracticeAttemptRead(ORMModel):
    id: UUID
    simulation_id: UUID
    mode: str
    status: str
    score: int | None
    started_at: datetime
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


__all__ = [
    "AttemptStatus",
    "CourseEnrolmentCreate",
    "CourseEnrolmentRead",
    "CourseEnrolmentUpdate",
    "CourseRead",
    "LearningCategoryRead",
    "LessonProgressCreate",
    "LessonProgressRead",
    "LessonProgressUpdate",
    "LessonRead",
    "LearningLocale",
    "LearningResourceRead",
    "PracticeAttemptCreate",
    "PracticeAttemptRead",
    "PracticeAttemptUpdate",
    "PracticeSimulationRead",
]
