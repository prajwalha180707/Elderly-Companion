"""Database engine, session factory and FastAPI session dependency.

The engine is created lazily on first use so importing the application (or
running unit tests that override the database dependency) never opens a
connection. Nothing here runs at application startup, which keeps the health
endpoints available even when PostgreSQL is not running.
"""

import threading
from collections.abc import Iterator
from typing import Any

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import Settings, get_settings

_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None
_lock = threading.Lock()


def _enable_sqlite_foreign_keys(dbapi_connection: Any, _record: Any) -> None:
    """Turn on SQLite foreign-key enforcement for one connection.

    SQLite ignores ``ON DELETE CASCADE`` and ``SET NULL`` unless this pragma is
    enabled. PostgreSQL enforces them natively; this keeps local development and
    the test suite consistent with production behaviour.
    """
    cursor = dbapi_connection.cursor()
    try:
        cursor.execute("PRAGMA foreign_keys=ON")
    finally:
        cursor.close()


def enable_sqlite_foreign_keys(engine: Engine) -> None:
    """Attach the SQLite foreign-key pragma listener to an existing engine."""
    if engine.dialect.name == "sqlite":
        event.listen(engine, "connect", _enable_sqlite_foreign_keys)


def create_engine_from_settings(settings: Settings) -> Engine:
    """Build a SQLAlchemy engine from application settings.

    SQLite needs special handling: ``check_same_thread`` is disabled so the
    TestClient's worker thread can share the connection, in-memory databases use
    ``StaticPool`` so every session sees the same schema, and foreign keys are
    enforced explicitly. Server-backed databases get ``pool_pre_ping`` to drop
    stale connections.
    """
    url = settings.sqlalchemy_database_url
    options: dict[str, Any] = {"echo": settings.database_echo, "future": True}

    if url.startswith("sqlite"):
        options["connect_args"] = {"check_same_thread": False}
        if ":memory:" in url:
            options["poolclass"] = StaticPool
    else:
        options["pool_pre_ping"] = True

    engine = create_engine(url, **options)
    enable_sqlite_foreign_keys(engine)
    return engine


def get_engine(settings: Settings | None = None) -> Engine:
    """Return the process-wide engine, creating it on first call."""
    global _engine
    if _engine is None:
        with _lock:
            if _engine is None:
                _engine = create_engine_from_settings(settings or get_settings())
    return _engine


def get_session_factory(settings: Settings | None = None) -> sessionmaker[Session]:
    """Return the process-wide session factory, creating it on first call."""
    global _session_factory
    if _session_factory is None:
        engine = get_engine(settings)
        with _lock:
            if _session_factory is None:
                _session_factory = sessionmaker(
                    bind=engine,
                    autoflush=False,
                    expire_on_commit=False,
                    class_=Session,
                )
    return _session_factory


def get_db() -> Iterator[Session]:
    """FastAPI dependency yielding a session that is always closed.

    Callers (repositories/services) decide when to commit. Tests override this
    dependency with an isolated in-memory session.
    """
    factory = get_session_factory()
    session = factory()
    try:
        yield session
    finally:
        session.close()


def dispose_engine() -> None:
    """Dispose the engine and forget it. Intended for tests and shutdown."""
    global _engine, _session_factory
    with _lock:
        if _engine is not None:
            _engine.dispose()
        _engine = None
        _session_factory = None
