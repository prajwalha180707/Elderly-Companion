"""Alembic migration tests.

SQLite proves the revision chain executes and downgrades cleanly. PostgreSQL
DDL is rendered offline so the SQL can be inspected without a server; this does
not prove that a live PostgreSQL database accepted the migration.
"""

from __future__ import annotations

import io
from contextlib import redirect_stdout
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, inspect
from sqlalchemy import text

from app.core.config import get_settings

BACKEND_DIR = Path(__file__).resolve().parents[1]

EXPECTED_TABLES = {
    "assistance_requests",
    "ai_usage_events",
    "appointments",
    "auth_sessions",
    "care_reminders",
    "care_events",
    "consent_records",
    "conversation_messages",
    "conversations",
    "course_enrolments",
    "courses",
    "doctors",
    "daily_routines",
    "emergency_contacts",
    "family_contacts",
    "family_invitations",
    "health_records",
    "healthcare_facilities",
    "learning_categories",
    "learning_category_translations",
    "lesson_progress",
    "lessons",
    "course_translations",
    "lesson_translations",
    "medical_documents",
    "medications",
    "practice_attempts",
    "practice_simulations",
    "saved_services",
    "service_applications",
    "service_categories",
    "service_category_translations",
    "services",
    "service_translations",
    "sharing_permissions",
    "user_preferences",
    "user_profiles",
    "wellness_check_ins",
    "users",
}


def alembic_config() -> Config:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    return config


def test_revision_identifiers_fit_alembic_version_column() -> None:
    scripts = ScriptDirectory.from_config(alembic_config())
    oversized = [
        script.revision
        for script in scripts.walk_revisions()
        if len(script.revision) > 32
    ]

    assert oversized == []


@pytest.fixture()
def database_url(tmp_path, monkeypatch):
    path = (tmp_path / "migration.db").as_posix()
    url = f"sqlite+pysqlite:///{path}"
    monkeypatch.setenv("DATABASE_URL", url)
    get_settings.cache_clear()
    try:
        yield url
    finally:
        get_settings.cache_clear()


def test_migration_runs_and_downgrades_on_sqlite(database_url: str) -> None:
    config = alembic_config()
    command.upgrade(config, "head")

    engine = create_engine(database_url)
    try:
        tables = set(inspect(engine).get_table_names()) - {"alembic_version"}
        assert tables == EXPECTED_TABLES
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT count(*) FROM learning_categories")) == 8
            assert connection.scalar(text("SELECT count(*) FROM courses WHERE is_published")) == 8
            assert connection.scalar(text("SELECT count(*) FROM lessons WHERE is_published")) == 44
            assert connection.scalar(text("SELECT count(*) FROM practice_simulations WHERE is_published")) == 1
            assert connection.scalar(
                text("SELECT count(*) FROM lesson_translations WHERE locale IN ('en', 'hi', 'kn')")
            ) == 132
            # Every one of the eight topics has at least one published course
            # with published lessons, so no topic card leads to an empty list.
            assert connection.scalar(
                text(
                    "SELECT count(*) FROM learning_categories c "
                    "WHERE NOT EXISTS (SELECT 1 FROM courses co "
                    "WHERE co.category_id = c.id AND co.is_published) "
                    "OR NOT EXISTS (SELECT 1 FROM lessons l "
                    "JOIN courses co ON co.id = l.course_id "
                    "WHERE co.category_id = c.id AND co.is_published AND l.is_published)"
                )
            ) == 0
    finally:
        engine.dispose()

    command.downgrade(config, "base")
    engine = create_engine(database_url)
    try:
        # Alembic keeps its own bookkeeping table at base; all product tables go.
        assert inspect(engine).get_table_names() == ["alembic_version"]
    finally:
        engine.dispose()


def test_postgresql_ddl_is_generated_offline(monkeypatch) -> None:
    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg://example:example@localhost:5432/example"
    )
    get_settings.cache_clear()
    try:
        buffer = io.StringIO()
        with redirect_stdout(buffer):
            command.upgrade(alembic_config(), "head", sql=True)
        sql = buffer.getvalue()
    finally:
        get_settings.cache_clear()

    assert "CREATE TABLE user_profiles" in sql
    assert "CREATE TABLE appointments" in sql
    assert "CREATE TABLE daily_routines" in sql
    assert "CREATE TABLE wellness_check_ins" in sql
    assert "CREATE TABLE ai_usage_events" in sql
    assert "CREATE TABLE course_translations" in sql
    assert "CREATE TABLE service_category_translations" in sql
    assert "CREATE TABLE service_translations" in sql
    assert "INSERT INTO learning_categories" in sql
    assert "INSERT INTO courses" in sql
    assert "INSERT INTO lessons" in sql
    assert "uq_lesson_translation_locale" in sql
    assert "ON DELETE CASCADE" in sql
    assert "DATE" in sql
    # The accessibility migration accepts all six interface themes.
    assert "'black_white'" in sql
    assert "'lavender_calm'" in sql
    # Migrations publish authored learning content only; they never create
    # demonstration accounts, doctors, conversations or user progress.
    data_inserts = [
        line
        for line in sql.upper().splitlines()
        if "INSERT INTO" in line and "ALEMBIC_VERSION" not in line
    ]
    assert data_inserts
    assert all(
        any(
            table in line
            for table in (
                "LEARNING_CATEGORIES",
                "COURSES",
                "LESSONS",
                "LEARNING_CATEGORY_TRANSLATIONS",
                "COURSE_TRANSLATIONS",
                "LESSON_TRANSLATIONS",
                "PRACTICE_SIMULATIONS",
            )
        )
        for line in data_inserts
    )
