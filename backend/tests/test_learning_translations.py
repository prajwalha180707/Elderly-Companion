"""Relational guarantees for multilingual learning catalogue content."""

from uuid import uuid4

import pytest
from sqlalchemy.exc import IntegrityError

from app.models.learning import (
    CategoryTranslation,
    Course,
    CourseTranslation,
    LearningCategory,
    Lesson,
    LessonTranslation,
)
from app.services.learning import extract_lesson_steps


def _create_catalogue(db_session):
    category = LearningCategory(slug="digital-skills", title="Canonical category")
    course_one = Course(
        slug="messaging", title="Canonical course one", category=category,
        is_published=True, sort_order=1,
    )
    course_two = Course(
        slug="maps", title="Canonical course two", category=category,
        is_published=True, sort_order=2,
    )
    lesson_one = Lesson(
        slug="open-app", title="Canonical lesson one", content="Canonical body one",
        course=course_one, is_published=True, sort_order=1,
    )
    lesson_two = Lesson(
        slug="send-message", title="Canonical lesson two", content="Canonical body two",
        course=course_one, is_published=True, sort_order=2,
    )
    category.translations.extend(
        [
            CategoryTranslation(locale="en", title="Digital skills", description="Basics"),
            CategoryTranslation(locale="hi", title="डिजिटल कौशल", description="मूल बातें"),
            CategoryTranslation(locale="kn", title="ಡಿಜಿಟಲ್ ಕೌಶಲ್ಯ", description="ಮೂಲಭೂತಗಳು"),
        ]
    )
    course_one.translations.extend(
        [
            CourseTranslation(locale="en", title="Messaging", description="Send messages"),
            CourseTranslation(locale="hi", title="संदेश भेजना", description="संदेश भेजें"),
            CourseTranslation(locale="kn", title="ಸಂದೇಶ ಕಳುಹಿಸುವುದು", description="ಸಂದೇಶ ಕಳುಹಿಸಿ"),
        ]
    )
    course_two.translations.append(
        CourseTranslation(locale="en", title="Maps", description="Find a place")
    )
    lesson_one.translations.extend(
        [
            LessonTranslation(locale="en", title="Open the app", summary="Start here", content="Open the messaging app."),
            LessonTranslation(locale="hi", title="ऐप खोलें", summary="यहाँ से शुरू करें", content="मैसेजिंग ऐप खोलें।"),
            LessonTranslation(locale="kn", title="ಆ್ಯಪ್ ತೆರೆಯಿರಿ", summary="ಇಲ್ಲಿ ಪ್ರಾರಂಭಿಸಿ", content="ಸಂದೇಶದ ಆ್ಯಪ್ ತೆರೆಯಿರಿ."),
        ]
    )
    db_session.add_all([category, course_one, course_two, lesson_one, lesson_two])
    db_session.commit()
    return category, course_one, course_two, lesson_one, lesson_two


@pytest.mark.parametrize(
    ("locale", "category_title", "course_title", "lesson_title", "lesson_content"),
    [
        ("en", "Digital skills", "Messaging", "Open the app", "Open the messaging app."),
        ("hi", "डिजिटल कौशल", "संदेश भेजना", "ऐप खोलें", "मैसेजिंग ऐप खोलें।"),
        ("kn", "ಡಿಜಿಟಲ್ ಕೌಶಲ್ಯ", "ಸಂದೇಶ ಕಳುಹಿಸುವುದು", "ಆ್ಯಪ್ ತೆರೆಯಿರಿ", "ಸಂದೇಶದ ಆ್ಯಪ್ ತೆರೆಯಿರಿ."),
    ],
)
def test_catalogue_api_returns_requested_language(
    client, db_session, locale, category_title, course_title, lesson_title, lesson_content
):
    _, course, _, _, _ = _create_catalogue(db_session)

    categories = client.get(f"/api/v1/learning/categories?locale={locale}")
    courses = client.get(f"/api/v1/learning/courses?locale={locale}")
    lessons = client.get(f"/api/v1/learning/courses/{course.id}/lessons?locale={locale}")

    assert categories.status_code == courses.status_code == lessons.status_code == 200
    assert categories.json()[0]["title"] == category_title
    assert categories.json()[0]["course_count"] == 2
    assert categories.json()[0]["lesson_count"] == 2
    assert courses.json()[0]["title"] == course_title
    lesson = lessons.json()[0]
    assert lesson["title"] == lesson_title
    assert lesson["content"] == lesson_content
    assert lesson["steps"] == []
    for record in (categories.json()[0], courses.json()[0], lesson):
        assert record["requested_locale"] == locale
        assert record["resolved_locale"] == locale
        assert record["is_fallback"] is False


@pytest.mark.parametrize(
    ("heading", "instruction"),
    [
        ("Steps:", "Open Contacts and choose Add contact."),
        ("कदम:", "Contacts खोलें और Add contact चुनें।"),
        ("ಹಂತಗಳು:", "Contacts ತೆರೆಯಿರಿ ಮತ್ತು Add contact ಆಯ್ಕೆಮಾಡಿ."),
    ],
)
def test_extract_lesson_steps_preserves_localized_numbered_instructions(heading, instruction):
    content = f"Introduction.\n\n{heading}\n1. {instruction}\n2. Save the change.\n\nExample: Check it."
    assert extract_lesson_steps(content) == [instruction, "Save the change."]


def test_learning_resources_are_localized_and_limited_to_relevant_lessons(client):
    for locale, expected_name, expected_description in [
        ("en", "WhatsApp", "Official messaging"),
        ("hi", "WhatsApp", "आधिकारिक संदेश"),
        ("kn", "WhatsApp", "ಅಧಿಕೃತ ಸಂದೇಶ"),
    ]:
        response = client.get(
            "/api/v1/learning/resources",
            params={
                "course_slug": "whatsapp-mastery",
                "lesson_slug": "send-a-message",
                "locale": locale,
            },
        )
        assert response.status_code == 200
        assert len(response.json()) == 1
        resource = response.json()[0]
        assert resource["name"] == expected_name
        assert expected_description in resource["description"]
        assert resource["play_store_url"] == (
            "https://play.google.com/store/apps/details?id=com.whatsapp"
        )

    unrelated = client.get(
        "/api/v1/learning/resources",
        params={
            "course_slug": "banking-awareness",
            "lesson_slug": "understand-your-bank-account",
        },
    )
    assert unrelated.status_code == 200
    assert unrelated.json() == []


def test_catalogue_api_uses_english_then_canonical_fallback(client, db_session):
    category = LearningCategory(
        slug="fallback", title="Canonical category", description="Canonical description"
    )
    category.translations.append(
        CategoryTranslation(locale="en", title="English category", description="English description")
    )
    db_session.add(category)
    db_session.commit()

    english_fallback = client.get("/api/v1/learning/categories?locale=hi").json()[0]
    assert english_fallback["title"] == "English category"
    assert english_fallback["requested_locale"] == "hi"
    assert english_fallback["resolved_locale"] == "en"
    assert english_fallback["is_fallback"] is True

    db_session.delete(category.translations[0])
    db_session.commit()
    db_session.expire_all()
    canonical_fallback = client.get("/api/v1/learning/categories?locale=kn").json()[0]
    assert canonical_fallback["title"] == "Canonical category"
    assert canonical_fallback["requested_locale"] == "kn"
    assert canonical_fallback["resolved_locale"] is None
    assert canonical_fallback["is_fallback"] is True


def test_catalogue_api_handles_entity_level_fallback_and_multiple_items(client, db_session):
    _, first_course, second_course, first_lesson, second_lesson = _create_catalogue(db_session)

    courses = client.get("/api/v1/learning/courses?locale=hi").json()
    assert len(courses) == 2
    assert [course["title"] for course in courses] == ["संदेश भेजना", "Maps"]
    assert courses[1]["resolved_locale"] == "en"
    assert courses[1]["is_fallback"] is True

    lessons = client.get(
        f"/api/v1/learning/courses/{first_course.id}/lessons?locale=hi"
    ).json()
    assert len(lessons) == 2
    assert lessons[0]["title"] == "ऐप खोलें"
    assert lessons[1]["title"] == "Canonical lesson two"
    assert lessons[1]["resolved_locale"] is None
    assert lessons[1]["content"] == "Canonical body two"
    assert second_course.id != first_course.id
    assert second_lesson.id != first_lesson.id


def test_catalogue_api_empty_default_compatibility_and_locale_validation(client, db_session):
    empty = client.get("/api/v1/learning/categories?locale=kn")
    assert empty.status_code == 200
    assert empty.json() == []

    category = LearningCategory(slug="compat", title="Existing canonical title")
    db_session.add(category)
    db_session.commit()
    default_response = client.get("/api/v1/learning/categories").json()[0]
    assert default_response["title"] == "Existing canonical title"
    assert default_response["slug"] == "compat"
    assert default_response["requested_locale"] == "en"
    assert default_response["resolved_locale"] is None
    assert default_response["is_fallback"] is True

    invalid = client.get("/api/v1/learning/categories?locale=fr")
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "validation_error"


def test_translations_link_to_canonical_records(db_session):
    category = LearningCategory(slug="category", title="Canonical category")
    course = Course(slug="course", title="Canonical course", category=category)
    lesson = Lesson(
        slug="lesson", title="Canonical lesson", content="Canonical content", course=course
    )
    category_translation = CategoryTranslation(locale="hi", title="श्रेणी", category=category)
    course_translation = CourseTranslation(locale="kn", title="ಕೋರ್ಸ್", course=course)
    lesson_translation = LessonTranslation(
        locale="hi", title="पाठ", content="पाठ सामग्री", lesson=lesson
    )
    db_session.add_all([category_translation, course_translation, lesson_translation])
    db_session.commit()

    assert category_translation.category is category
    assert course_translation.course is course
    assert lesson_translation.lesson is lesson
    assert lesson_translation.lesson.course is category.courses[0]


def test_deleting_canonical_record_cascades_to_its_translations(db_session):
    category = LearningCategory(slug="category", title="Category")
    db_session.add(category)
    db_session.flush()
    translation = CategoryTranslation(category=category, locale="kn", title="ವರ್ಗ")
    db_session.add(translation)
    db_session.commit()
    translation_id = translation.id

    db_session.delete(category)
    db_session.commit()
    db_session.expire_all()

    assert db_session.get(CategoryTranslation, translation_id) is None


@pytest.mark.parametrize(
    ("parent", "model", "parent_key", "kwargs"),
    [
        (LearningCategory(slug="category", title="Category"), CategoryTranslation, "category_id", {"title": "Duplicate"}),
        (Course(slug="course", title="Course", category=LearningCategory(slug="course-cat", title="Category")), CourseTranslation, "course_id", {"title": "Duplicate"}),
        (Lesson(slug="lesson", title="Lesson", content="Content", course=Course(slug="lesson-course", title="Course", category=LearningCategory(slug="lesson-cat", title="Category"))), LessonTranslation, "lesson_id", {"title": "Duplicate", "content": "Content"}),
    ],
)
def test_duplicate_locale_is_rejected(db_session, parent, model, parent_key, kwargs):
    db_session.add(parent)
    db_session.flush()
    db_session.add_all(
        [model(locale="en", **kwargs, **{parent_key: parent.id}), model(locale="en", **kwargs, **{parent_key: parent.id})]
    )
    with pytest.raises(IntegrityError):
        db_session.commit()


@pytest.mark.parametrize(
    ("model", "kwargs"),
    [
        (CategoryTranslation, {"category_id": uuid4(), "title": "Orphan"}),
        (CourseTranslation, {"course_id": uuid4(), "title": "Orphan"}),
        (LessonTranslation, {"lesson_id": uuid4(), "title": "Orphan", "content": "Content"}),
    ],
)
def test_translation_requires_existing_parent_when_sqlite_foreign_keys_are_enabled(
    db_session, model, kwargs
):
    db_session.add(model(locale="en", **kwargs))
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_unsupported_locale_is_rejected(db_session):
    category = LearningCategory(slug="category", title="Category")
    db_session.add(category)
    db_session.flush()
    db_session.add(CategoryTranslation(category_id=category.id, locale="fr", title="Catégorie"))
    with pytest.raises(IntegrityError):
        db_session.commit()
