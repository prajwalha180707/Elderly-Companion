"""Full registration-to-profile flow against a migrated temporary database."""

from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import inspect, select, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.security import verify_password
from app.db.session import create_engine_from_settings, get_db
from app.main import create_app
from app.models import User

BACKEND_DIR = Path(__file__).resolve().parents[1]
PASSWORD = "TemporaryTestPass42"


@pytest.fixture()
def migrated_registration_client(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> Iterator[tuple[TestClient, Engine, Settings]]:
    """Apply all migrations to an isolated on-disk SQLite database."""
    database_path = (tmp_path / "registration-integration.sqlite3").as_posix()
    database_url = f"sqlite+pysqlite:///{database_path}"
    monkeypatch.setenv("DATABASE_URL", database_url)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("JWT_SECRET_KEY", "integration-only-test-key-never-deployed")
    get_settings.cache_clear()

    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    command.upgrade(config, "head")

    settings = get_settings()
    engine = create_engine_from_settings(settings)
    application = create_app(settings)

    def override_get_db() -> Iterator[Session]:
        with Session(engine, expire_on_commit=False) as session:
            yield session

    application.dependency_overrides[get_db] = override_get_db
    application.dependency_overrides[get_settings] = lambda: settings
    try:
        with TestClient(application) as client:
            yield client, engine, settings
    finally:
        application.dependency_overrides.clear()
        engine.dispose()
        get_settings.cache_clear()


def test_registration_persists_secure_account_and_supports_login_and_profile(
    migrated_registration_client: tuple[TestClient, object, object],
) -> None:
    client, engine, _settings = migrated_registration_client
    payload = {
        "full_name": "Temporary Integration User",
        "email": "Audit.Test+Registration@Example.COM",
        "password": PASSWORD,
        "preferred_language": "kn",
    }

    registered = client.post("/api/v1/auth/register", json=payload)
    assert registered.status_code == 201, registered.text
    response_body = registered.json()
    assert response_body["email"] == "audit.test+registration@example.com"
    assert response_body["full_name"] == "Temporary Integration User"
    assert response_body["preferred_language"] == "kn"
    assert "password" not in response_body
    assert "hashed_password" not in response_body
    assert PASSWORD not in registered.text

    with engine.connect() as connection:
        assert inspect(connection).get_table_names()
        revision = connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        assert revision == "0010_published_learning_catalogue"
    with Session(engine) as session:
        user = session.scalar(select(User).where(User.email == response_body["email"]))
        assert user is not None
        assert user.email == "audit.test+registration@example.com"
        assert user.hashed_password.startswith("$argon2id$")
        assert user.hashed_password != PASSWORD
        assert verify_password(PASSWORD, user.hashed_password)
        assert not verify_password("not-the-password", user.hashed_password)

    duplicate = client.post(
        "/api/v1/auth/register",
        json={**payload, "email": "AUDIT.TEST+REGISTRATION@example.com"},
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "email_already_registered"

    invalid = client.post(
        "/api/v1/auth/register",
        json={**payload, "email": "invalid-email"},
    )
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "validation_error"

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "AUDIT.TEST+REGISTRATION@example.com", "password": PASSWORD},
    )
    assert login.status_code == 200, login.text
    tokens = login.json()
    assert tokens["access_token"] and tokens["refresh_token"]
    assert PASSWORD not in login.text

    profile = client.get(
        "/api/v1/profile",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert profile.status_code == 200, profile.text
    assert profile.json()["email"] == "audit.test+registration@example.com"
    assert profile.json()["full_name"] == "Temporary Integration User"
