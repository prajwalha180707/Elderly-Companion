"""Database session factory initialization tests."""

import subprocess
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]


def test_first_session_factory_initialization_does_not_deadlock() -> None:
    script = (
        "from sqlalchemy import text;"
        "from app.core.config import Settings;"
        "from app.db.session import get_session_factory;"
        "session=get_session_factory(Settings(database_url='sqlite+pysqlite:///:memory:'))();"
        "assert session.scalar(text('SELECT 1')) == 1;"
        "session.close()"
    )
    subprocess.run(
        [sys.executable, "-c", script],
        cwd=BACKEND_DIR,
        check=True,
        timeout=10,
        capture_output=True,
        text=True,
    )
