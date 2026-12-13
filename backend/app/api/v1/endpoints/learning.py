"""Digital Learning, Practice Zone and public catalogue endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.v1.endpoints.crud import build_owned_router
from app.db.session import get_db
from app.schemas.learning import (
    CourseEnrolmentCreate,
    CourseEnrolmentRead,
    CourseEnrolmentUpdate,
    CourseRead,
    LearningCategoryRead,
    LessonProgressCreate,
    LessonProgressRead,
    LessonProgressUpdate,
    LessonRead,
    LearningResourceRead,
    PracticeAttemptCreate,
    PracticeAttemptRead,
    PracticeAttemptUpdate,
    PracticeSimulationRead,
    LearningLocale,
)
from app.services.learning import (
    CourseEnrolmentService,
    LearningCatalogService,
    extract_lesson_steps,
    localize_catalogue_record,
    LessonProgressService,
    PracticeAttemptService,
)
from app.services.learning_resources import lesson_resources

router = APIRouter()

router.include_router(
    build_owned_router(
        prefix="/learning/enrolments",
        tag="learning",
        service_factory=CourseEnrolmentService,
        create_schema=CourseEnrolmentCreate,
        update_schema=CourseEnrolmentUpdate,
        read_schema=CourseEnrolmentRead,
        label="course enrolments",
        create_label="a course enrolment",
    )
)
router.include_router(
    build_owned_router(
        prefix="/learning/progress",
        tag="learning",
        service_factory=LessonProgressService,
        create_schema=LessonProgressCreate,
        update_schema=LessonProgressUpdate,
        read_schema=LessonProgressRead,
        label="lesson progress",
        create_label="lesson progress",
    )
)
router.include_router(
    build_owned_router(
        prefix="/practice/attempts",
        tag="practice",
        service_factory=PracticeAttemptService,
        create_schema=PracticeAttemptCreate,
        update_schema=PracticeAttemptUpdate,
        read_schema=PracticeAttemptRead,
        label="practice attempts",
        create_label="a practice attempt",
    )
)


@router.get(
    "/learning/categories",
    response_model=list[LearningCategoryRead],
    summary="List learning categories",
    description="Public catalogue content. No account is needed to read it.",
    tags=["learning"],
)
def list_learning_categories(
    locale: LearningLocale = Query(default="en"), db: Session = Depends(get_db)
):
    catalog = LearningCatalogService(db)
    categories = catalog.published_categories()
    counts = catalog.published_category_counts()
    return [
        {
            "id": category.id,
            "slug": category.slug,
            "sort_order": category.sort_order,
            "course_count": counts.get(category.id, (0, 0))[0],
            "lesson_count": counts.get(category.id, (0, 0))[1],
            **localize_catalogue_record(category, locale, ("title", "description")),
        }
        for category in categories
    ]


@router.get(
    "/learning/courses",
    response_model=list[CourseRead],
    summary="List published courses",
    tags=["learning"],
)
def list_courses(
    category_id: UUID | None = Query(default=None),
    locale: LearningLocale = Query(default="en"),
    db: Session = Depends(get_db),
):
    courses = LearningCatalogService(db).published_courses(category_id)
    return [
        {
            "id": course.id,
            "category_id": course.category_id,
            "slug": course.slug,
            "level": course.level,
            "is_published": course.is_published,
            "sort_order": course.sort_order,
            **localize_catalogue_record(course, locale, ("title", "description")),
        }
        for course in courses
    ]


@router.get(
    "/learning/courses/{course_id}/lessons",
    response_model=list[LessonRead],
    summary="List published lessons in a course",
    tags=["learning"],
)
def list_lessons(
    course_id: UUID,
    locale: LearningLocale = Query(default="en"),
    db: Session = Depends(get_db),
):
    lessons = LearningCatalogService(db).published_lessons(course_id)
    localized_lessons = []
    for lesson in lessons:
        localized = localize_catalogue_record(
            lesson, locale, ("title", "summary", "content")
        )
        localized_lessons.append({
            "id": lesson.id,
            "course_id": lesson.course_id,
            "slug": lesson.slug,
            "estimated_minutes": lesson.estimated_minutes,
            "sort_order": lesson.sort_order,
            "is_published": lesson.is_published,
            **localized,
            "steps": extract_lesson_steps(str(localized["content"])),
        })
    return localized_lessons


@router.get(
    "/learning/resources",
    response_model=list[LearningResourceRead],
    summary="List official resources for a learning lesson",
    description="Returns only curated official applications and websites for the requested lesson.",
    tags=["learning"],
)
def list_lesson_resources(
    course_slug: str,
    lesson_slug: str,
    locale: LearningLocale = Query(default="en"),
):
    return lesson_resources(course_slug, lesson_slug, locale)


@router.get(
    "/practice/simulations",
    response_model=list[PracticeSimulationRead],
    summary="List published practice simulations",
    tags=["practice"],
)
def list_simulations(db: Session = Depends(get_db)):
    return LearningCatalogService(db).published_simulations()


__all__ = ["router"]
