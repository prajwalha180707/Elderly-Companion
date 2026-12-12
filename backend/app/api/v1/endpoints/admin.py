"""Protected catalogue management APIs for explicitly promoted administrators."""
from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, status
from pydantic import AnyUrl, BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import require_admin
from app.core.exceptions import AppError
from app.db.session import get_db
from app.models.learning import CategoryTranslation, Course, CourseTranslation, LearningCategory, Lesson, LessonTranslation
from app.models.services import Service, ServiceCategory, ServiceCategoryTranslation, ServiceTranslation
from app.models.user import User

router = APIRouter(prefix="/admin", tags=["admin"])
Locale = Literal["en", "hi", "kn"]


class CategoryInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    slug: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=1, max_length=160)
    description: str | None = None
    sort_order: int = 0
    is_active: bool = True
    translations: dict[Locale, dict[str, str | None]] = Field(default_factory=dict)


class CourseInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category_id: UUID
    slug: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    level: Literal["beginner", "intermediate", "advanced"] | None = None
    sort_order: int = 0
    is_published: bool = False
    translations: dict[Locale, dict[str, str | None]] = Field(default_factory=dict)


class LessonInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    course_id: UUID
    slug: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=200)
    summary: str | None = None
    content: str = Field(min_length=1)
    estimated_minutes: int = Field(default=5, gt=0)
    sort_order: int = 0
    is_published: bool = False
    translations: dict[Locale, dict[str, str | None]] = Field(default_factory=dict)


class ServiceCategoryInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    slug: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=1, max_length=160)
    description: str | None = None
    sort_order: int = 0
    is_active: bool = True
    translations: dict[Locale, dict[str, str | None]] = Field(default_factory=dict)


class ServiceInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category_id: UUID
    slug: str = Field(min_length=1, max_length=120)
    name: str = Field(min_length=1, max_length=200)
    description: str | None = None
    provider: str | None = None
    official_url: AnyUrl
    verified_at: datetime | None = None
    is_verified: bool = False
    is_active: bool = False
    translations: dict[Locale, dict[str, str | None]] = Field(default_factory=dict)

    @field_validator("official_url")
    @classmethod
    def https_only(cls, value: AnyUrl) -> AnyUrl:
        if value.scheme != "https":
            raise ValueError("Official service links must use HTTPS.")
        return value


def _translated_payload(record, relation_name: str) -> dict:
    data = {key: value for key, value in record.__dict__.items() if not key.startswith("_")}
    data["translations"] = [
        {key: value for key, value in item.__dict__.items() if not key.startswith("_")}
        for item in getattr(record, relation_name)
    ]
    return data


def _persist_translations(db: Session, record, rows: dict, model, parent_field: str, fields: tuple[str, ...]) -> None:
    existing = {row.locale: row for row in db.scalars(select(model).where(getattr(model, parent_field) == record.id)).all()}
    for locale, content in rows.items():
        if any(not content.get(field) for field in fields if field in ("title", "content")):
            raise AppError(f"The {locale} translation is missing required content.", code="translation_incomplete", status_code=422)
        item = existing.get(locale)
        if item is None:
            item = model(**{parent_field: record.id, "locale": locale})
            db.add(item)
        for field in fields:
            if field in content:
                setattr(item, field, content[field])


def _require_translation_completeness(db: Session, record, model, parent_field: str, required: tuple[str, ...]) -> None:
    rows = db.scalars(select(model).where(getattr(model, parent_field) == record.id)).all()
    by_locale = {row.locale: row for row in rows}
    missing = [locale for locale in ("en", "hi", "kn") if locale not in by_locale or any(not getattr(by_locale[locale], field) for field in required)]
    if missing:
        raise AppError("Add complete English, Hindi and Kannada translations before publishing.", code="translation_incomplete", status_code=422, details={"missing_locales": missing})


@router.get("/learning/categories")
def admin_categories(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(LearningCategory).options(selectinload(LearningCategory.translations)).order_by(LearningCategory.sort_order)).all()
    return [_translated_payload(record, "translations") for record in rows]


@router.post("/learning/categories", status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    data = payload.model_dump(exclude={"translations"}); record = LearningCategory(**data); db.add(record); db.flush()
    _persist_translations(db, record, payload.translations, CategoryTranslation, "category_id", ("title", "description"))
    if payload.is_active: _require_translation_completeness(db, record, CategoryTranslation, "category_id", ("title",))
    db.commit(); db.refresh(record); return record


@router.put("/learning/categories/{record_id}")
def update_category(record_id: UUID, payload: CategoryInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record = db.get(LearningCategory, record_id)
    if record is None: raise AppError("Category not found.", code="not_found", status_code=404)
    for key, value in payload.model_dump(exclude={"translations"}).items(): setattr(record, key, value)
    _persist_translations(db, record, payload.translations, CategoryTranslation, "category_id", ("title", "description"))
    if payload.is_active: _require_translation_completeness(db, record, CategoryTranslation, "category_id", ("title",))
    db.commit(); db.refresh(record); return record


@router.delete("/learning/categories/{record_id}", status_code=204)
def delete_category(record_id: UUID, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record = db.get(LearningCategory, record_id)
    if record is None: raise AppError("Category not found.", code="not_found", status_code=404)
    db.delete(record); db.commit()


@router.get("/learning/courses")
def admin_courses(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(Course).options(selectinload(Course.translations)).order_by(Course.category_id, Course.sort_order)).all()
    return [_translated_payload(record, "translations") for record in rows]


@router.post("/learning/courses", status_code=201)
def create_course(payload: CourseInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.get(LearningCategory, payload.category_id) is None: raise AppError("Category not found.", code="not_found", status_code=404)
    record = Course(**payload.model_dump(exclude={"translations", "is_published"}), is_published=False); db.add(record); db.flush()
    _persist_translations(db, record, payload.translations, CourseTranslation, "course_id", ("title", "description"))
    db.commit(); db.refresh(record)
    if payload.is_published: _require_translation_completeness(db, record, CourseTranslation, "course_id", ("title",)); record.is_published=True; db.commit(); db.refresh(record)
    return record


@router.put("/learning/courses/{record_id}")
def update_course(record_id: UUID, payload: CourseInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record = db.get(Course, record_id)
    if record is None: raise AppError("Course not found.", code="not_found", status_code=404)
    _persist_translations(db, record, payload.translations, CourseTranslation, "course_id", ("title", "description"))
    for key, value in payload.model_dump(exclude={"translations", "is_published"}).items(): setattr(record, key, value)
    if payload.is_published: _require_translation_completeness(db, record, CourseTranslation, "course_id", ("title",))
    record.is_published = payload.is_published; db.commit(); db.refresh(record); return record


@router.delete("/learning/courses/{record_id}", status_code=204)
def delete_course(record_id: UUID, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record = db.get(Course, record_id)
    if record is None: raise AppError("Course not found.", code="not_found", status_code=404)
    db.delete(record); db.commit()


@router.get("/learning/lessons")
def admin_lessons(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(Lesson).options(selectinload(Lesson.translations)).order_by(Lesson.course_id, Lesson.sort_order)).all()
    return [_translated_payload(record, "translations") for record in rows]


@router.post("/learning/lessons", status_code=201)
def create_lesson(payload: LessonInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.get(Course, payload.course_id) is None: raise AppError("Course not found.", code="not_found", status_code=404)
    record = Lesson(**payload.model_dump(exclude={"translations", "is_published"}), is_published=False); db.add(record); db.flush()
    _persist_translations(db, record, payload.translations, LessonTranslation, "lesson_id", ("title", "content", "summary")); db.commit(); db.refresh(record)
    if payload.is_published: _require_translation_completeness(db, record, LessonTranslation, "lesson_id", ("title", "content")); record.is_published=True; db.commit(); db.refresh(record)
    return record


@router.put("/learning/lessons/{record_id}")
def update_lesson(record_id: UUID, payload: LessonInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record = db.get(Lesson, record_id)
    if record is None: raise AppError("Lesson not found.", code="not_found", status_code=404)
    _persist_translations(db, record, payload.translations, LessonTranslation, "lesson_id", ("title", "content", "summary"))
    for key, value in payload.model_dump(exclude={"translations", "is_published"}).items(): setattr(record, key, value)
    if payload.is_published: _require_translation_completeness(db, record, LessonTranslation, "lesson_id", ("title", "content"))
    record.is_published=payload.is_published; db.commit(); db.refresh(record); return record


@router.delete("/learning/lessons/{record_id}", status_code=204)
def delete_lesson(record_id: UUID, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record=db.get(Lesson, record_id)
    if record is None: raise AppError("Lesson not found.", code="not_found", status_code=404)
    db.delete(record); db.commit()


@router.get("/services/categories")
def admin_service_categories(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(ServiceCategory).options(selectinload(ServiceCategory.translations)).order_by(ServiceCategory.sort_order)).all()
    return [_translated_payload(record, "translations") for record in rows]


@router.post("/services/categories", status_code=201)
def create_service_category(payload: ServiceCategoryInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record=ServiceCategory(**payload.model_dump(exclude={"translations"})); db.add(record); db.flush()
    _persist_translations(db, record, payload.translations, ServiceCategoryTranslation, "category_id", ("title", "description"))
    db.commit(); db.refresh(record); return record


@router.put("/services/categories/{record_id}")
def update_service_category(record_id: UUID, payload: ServiceCategoryInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record=db.get(ServiceCategory, record_id)
    if record is None: raise AppError("Service category not found.", code="not_found", status_code=404)
    for key,value in payload.model_dump(exclude={"translations"}).items(): setattr(record,key,value)
    _persist_translations(db, record, payload.translations, ServiceCategoryTranslation, "category_id", ("title", "description"))
    db.commit(); db.refresh(record); return record


@router.delete("/services/categories/{record_id}", status_code=204)
def delete_service_category(record_id: UUID, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record=db.get(ServiceCategory, record_id)
    if record is None: raise AppError("Service category not found.", code="not_found", status_code=404)
    db.delete(record); db.commit()


@router.get("/services")
def admin_services(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(Service).options(selectinload(Service.translations)).order_by(Service.name)).all()
    return [_translated_payload(record, "translations") for record in rows]


@router.post("/services", status_code=201)
def create_service(payload: ServiceInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.get(ServiceCategory,payload.category_id) is None: raise AppError("Service category not found.",code="not_found",status_code=404)
    verified_at=(payload.verified_at or datetime.now(timezone.utc)) if payload.is_verified else None
    record=Service(**{**payload.model_dump(exclude={"translations"}),"official_url":str(payload.official_url),"verified_at":verified_at}); db.add(record); db.flush()
    _persist_translations(db, record, payload.translations, ServiceTranslation, "service_id", ("name", "description", "provider"))
    db.commit(); db.refresh(record); return record


@router.put("/services/{record_id}")
def update_service(record_id: UUID, payload: ServiceInput, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record=db.get(Service,record_id)
    if record is None: raise AppError("Service not found.",code="not_found",status_code=404)
    values=payload.model_dump(exclude={"translations"}); values["official_url"]=str(payload.official_url)
    if values["category_id"] != record.category_id and db.get(ServiceCategory,values["category_id"]) is None: raise AppError("Service category not found.",code="not_found",status_code=404)
    was_verified=record.is_verified
    _persist_translations(db, record, payload.translations, ServiceTranslation, "service_id", ("name", "description", "provider"))
    for key,value in values.items(): setattr(record,key,value)
    record.verified_at=payload.verified_at if record.is_verified and payload.verified_at else datetime.now(timezone.utc) if record.is_verified and not was_verified else record.verified_at if record.is_verified else None
    db.commit(); db.refresh(record); return record


@router.delete("/services/{record_id}", status_code=204)
def delete_service(record_id: UUID, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    record=db.get(Service,record_id)
    if record is None: raise AppError("Service not found.",code="not_found",status_code=404)
    db.delete(record); db.commit()
