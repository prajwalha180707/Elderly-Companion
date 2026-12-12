"""Refresh-token session persistence.

Only a hash of each token is ever written. The token itself is returned to the
client by the auth service and never stored or logged.
"""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.auth_session import AuthSession


def hash_token(token: str) -> str:
    """Return the SHA-256 hex digest used for storage and lookup."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


class AuthSessionRepository:
    """Records issued refresh tokens for audit and future revocation."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def record(
        self,
        user_id: UUID,
        *,
        token_hash: str,
        expires_at: datetime,
    ) -> AuthSession:
        record = AuthSession(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self._session.add(record)
        self._session.commit()
        self._session.refresh(record)
        return record

    def get_by_hash(self, token_hash: str, *, for_update: bool = False) -> AuthSession | None:
        statement = select(AuthSession).where(AuthSession.token_hash == token_hash)
        if for_update:
            statement = statement.with_for_update()
        return self._session.scalar(statement)

    def rotate(self, record: AuthSession, *, token_hash: str, expires_at: datetime) -> AuthSession:
        """Replace the refresh credential while preserving its access-session id."""
        record.token_hash = token_hash
        record.expires_at = expires_at
        record.last_used_at = datetime.now(tz=timezone.utc)
        self._session.commit()
        self._session.refresh(record)
        return record

    def revoke(self, record: AuthSession) -> None:
        record.revoked_at = datetime.now(tz=timezone.utc)
        self._session.commit()

    def purge_expired(self, *, before: datetime | None = None) -> int:
        """Delete expired session rows. Returns the number removed."""
        from sqlalchemy import delete

        cutoff = before or datetime.now(tz=timezone.utc)
        result = self._session.execute(
            delete(AuthSession).where(AuthSession.expires_at < cutoff)
        )
        self._session.commit()
        return int(result.rowcount or 0)


__all__ = ["AuthSessionRepository", "hash_token"]
