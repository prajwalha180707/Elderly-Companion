"""Password hashing and JSON Web Token helpers.

Passwords are hashed with Argon2id through ``pwdlib``; tokens are signed with
``PyJWT``. This module never logs passwords, password hashes or token values,
and failure messages never reveal which part of a credential was wrong.
"""

from datetime import datetime, timedelta, timezone
from typing import Any, Final
from uuid import UUID, uuid4

import jwt
from pwdlib import PasswordHash
from pwdlib.exceptions import PwdlibError

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError

ACCESS_TOKEN_TYPE: Final = "access"
REFRESH_TOKEN_TYPE: Final = "refresh"

#: Password hasher using pwdlib's recommended configuration (Argon2id).
_password_hash = PasswordHash.recommended()

_INVALID_TOKEN_MESSAGE: Final = "Invalid authentication token."
_EXPIRED_TOKEN_MESSAGE: Final = "Your session has expired. Please sign in again."


def hash_password(password: str) -> str:
    """Hash a plaintext password for storage."""
    return _password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    """Return True when ``password`` matches ``hashed_password``.

    A malformed or unknown hash is treated as a failed verification instead of
    raising, so a corrupted row can never leak hashing internals to a caller.
    """
    if not password or not hashed_password:
        return False
    try:
        return _password_hash.verify(password, hashed_password)
    except (PwdlibError, ValueError, TypeError):
        return False


def _expiry(minutes: int) -> timedelta:
    return timedelta(minutes=minutes)


def _encode_token(
    subject: UUID | str,
    *,
    token_type: str,
    expires_delta: timedelta,
    settings: Settings,
    session_id: UUID | str | None = None,
) -> str:
    issued_at = datetime.now(tz=timezone.utc)
    payload = {
        "sub": str(subject),
        "iat": issued_at,
        "exp": issued_at + expires_delta,
        "iss": settings.jwt_issuer,
        "type": token_type,
        # A unique id per token keeps two logins in the same second distinct,
        # which matters for hashed refresh-token session records.
        "jti": str(uuid4()),
    }
    if session_id is not None:
        payload["sid"] = str(session_id)
    return jwt.encode(
        payload,
        settings.jwt_secret(),
        algorithm=settings.jwt_algorithm,
    )


def create_access_token(
    subject: UUID | str,
    *,
    settings: Settings | None = None,
    expires_delta: timedelta | None = None,
    session_id: UUID | str | None = None,
) -> str:
    """Create a short-lived access token for a user identifier."""
    app_settings = settings or get_settings()
    return _encode_token(
        subject,
        token_type=ACCESS_TOKEN_TYPE,
        expires_delta=expires_delta or _expiry(app_settings.access_token_expire_minutes),
        settings=app_settings,
        session_id=session_id,
    )


def create_refresh_token(
    subject: UUID | str,
    *,
    settings: Settings | None = None,
    expires_delta: timedelta | None = None,
) -> str:
    """Create a long-lived refresh token for a user identifier."""
    app_settings = settings or get_settings()
    return _encode_token(
        subject,
        token_type=REFRESH_TOKEN_TYPE,
        expires_delta=expires_delta or _expiry(app_settings.refresh_token_expire_minutes),
        settings=app_settings,
    )


def decode_token(
    token: str,
    expected_type: str,
    *,
    settings: Settings | None = None,
) -> dict[str, Any]:
    """Verify a token and return its claims.

    Raises :class:`AppError` (401) with ``expired_token`` or ``invalid_token``
    as appropriate. ``expected_type`` prevents a refresh token from being used
    as an access token and vice versa.
    """
    app_settings = settings or get_settings()
    try:
        payload = jwt.decode(
            token,
            app_settings.jwt_secret(),
            algorithms=[app_settings.jwt_algorithm],
            issuer=app_settings.jwt_issuer,
            options={"require": ["exp", "iat", "iss", "sub", "type"]},
        )
    except jwt.ExpiredSignatureError as exc:
        raise AppError(
            _EXPIRED_TOKEN_MESSAGE, code="expired_token", status_code=401
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise AppError(
            _INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401
        ) from exc

    if payload.get("type") != expected_type:
        raise AppError(_INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401)
    return payload


def token_subject(payload: dict[str, Any]) -> UUID:
    """Extract the user identifier from verified token claims."""
    try:
        return UUID(str(payload.get("sub")))
    except (TypeError, ValueError) as exc:
        raise AppError(
            _INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401
        ) from exc
