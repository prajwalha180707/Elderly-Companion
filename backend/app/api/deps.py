"""Reusable FastAPI dependencies."""

from datetime import datetime, timezone
from uuid import UUID
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.ai.factory import build_provider
from app.ai.provider import ChatProvider
from app.ai.rate_limit import InMemoryRateLimiter
from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.security import ACCESS_TOKEN_TYPE, decode_token, token_subject
from app.db.session import get_db
from app.models.user import User
from app.models.auth_session import AuthSession
from app.repositories.user import UserRepository
from app.services.auth import INACTIVE_ACCOUNT_MESSAGE, INVALID_TOKEN_MESSAGE

MISSING_TOKEN_MESSAGE = "Authentication required. Please sign in."

# ``auto_error=False`` lets us answer with the shared AppError envelope instead
# of Starlette's default response. Both native clients and the web app send
# ``Authorization: Bearer <token>``; API clients can try it from /docs.
bearer_scheme = HTTPBearer(
    auto_error=False,
    description="Access token issued by POST /api/v1/auth/login.",
)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> User:
    """Resolve the authenticated user from the Authorization header.

    Raises 401 ``missing_token`` when the header is absent, 401
    ``invalid_token``/``expired_token`` when the token is unusable, and 403
    ``inactive_account`` when the account has been deactivated (consistent
    with the login endpoint).
    """
    if credentials is None or not credentials.credentials:
        raise AppError(MISSING_TOKEN_MESSAGE, code="missing_token", status_code=401)

    payload = decode_token(
        credentials.credentials,
        ACCESS_TOKEN_TYPE,
        settings=settings,
    )
    user = UserRepository(db).get_by_id(token_subject(payload))
    if user is None:
        raise AppError(INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401)
    _require_active_session(db, payload, user)
    if not user.is_active:
        raise AppError(INACTIVE_ACCOUNT_MESSAGE, code="inactive_account", status_code=403)
    return user


def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> User | None:
    """Resolve an optional account for guest-compatible endpoints."""
    if credentials is None or not credentials.credentials:
        return None
    payload = decode_token(credentials.credentials, ACCESS_TOKEN_TYPE, settings=settings)
    user = UserRepository(db).get_by_id(token_subject(payload))
    if user is None:
        raise AppError(INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401)
    _require_active_session(db, payload, user)
    if not user.is_active:
        raise AppError(INACTIVE_ACCOUNT_MESSAGE, code="inactive_account", status_code=403)
    return user


def _require_active_session(db: Session, payload: dict, user: User) -> None:
    session_id = payload.get("sid")
    try:
        parsed_id = UUID(str(session_id))
    except (TypeError, ValueError) as exc:
        raise AppError(INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401) from exc
    session = db.get(AuthSession, parsed_id)
    if session is None or session.user_id != user.id or session.revoked_at is not None:
        raise AppError(INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401)
    expiry = session.expires_at
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)
    if expiry <= datetime.now(timezone.utc):
        raise AppError(INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401)


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Deny administrative access unless an operator explicitly promoted the account."""
    if not current_user.is_admin:
        raise AppError("Administrator access is required.", code="admin_required", status_code=403)
    return current_user


def get_chat_provider(settings: Settings = Depends(get_settings)) -> ChatProvider:
    """Return the configured AI provider.

    Raises 503 ``ai_not_configured`` when no API key is present, so the
    endpoint fails honestly instead of returning a fabricated answer.
    """
    return build_provider(settings)


def get_rate_limiter(request: Request) -> InMemoryRateLimiter:
    """Return the application-wide AI rate limiter created in ``create_app``."""
    limiter = getattr(request.app.state, "ai_rate_limiter", None)
    if not isinstance(limiter, InMemoryRateLimiter):
        raise AppError(
            "The AI assistant is not available right now.",
            code="ai_not_configured",
            status_code=503,
        )
    return limiter


def get_auth_login_rate_limiter(request: Request) -> InMemoryRateLimiter:
    """Return the per-process login abuse limiter."""
    limiter = getattr(request.app.state, "auth_login_rate_limiter", None)
    if not isinstance(limiter, InMemoryRateLimiter):
        raise AppError("Sign-in is temporarily unavailable.", code="auth_unavailable", status_code=503)
    return limiter
