"""Shared pytest fixtures.

Every test runs against its own in-memory SQLite database exposed through the
same ``get_db`` dependency the application uses, so no PostgreSQL server is
required. The module-level engine is disposed around each test to guarantee
state does not leak between test functions.
"""

from collections.abc import Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db.session import dispose_engine, enable_sqlite_foreign_keys, get_db
from app.main import create_app
from app.models import Base


@pytest.fixture(autouse=True)
def _reset_module_engine() -> Iterator[None]:
    """Keep the lazily created production engine from leaking between tests."""
    dispose_engine()
    yield
    dispose_engine()


@pytest.fixture()
def db_engine() -> Iterator[Engine]:
    """A fresh in-memory SQLite database with the full schema applied."""
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    enable_sqlite_foreign_keys(engine)
    Base.metadata.create_all(engine)
    try:
        yield engine
    finally:
        Base.metadata.drop_all(engine)
        engine.dispose()


@pytest.fixture()
def db_session(db_engine: Engine) -> Iterator[Session]:
    """Session used by tests to assert on or arrange persisted state."""
    with Session(db_engine, expire_on_commit=False) as session:
        yield session


@pytest.fixture()
def app(db_session: Session) -> Iterator[FastAPI]:
    """A fresh application whose database dependency points at SQLite."""
    application = create_app()

    def override_get_db() -> Iterator[Session]:
        yield db_session

    application.dependency_overrides[get_db] = override_get_db
    try:
        yield application
    finally:
        application.dependency_overrides.clear()


@pytest.fixture()
def client(app: FastAPI) -> Iterator[TestClient]:
    """Provide a test client bound to a fresh application instance."""
    with TestClient(app) as test_client:
        yield test_client
