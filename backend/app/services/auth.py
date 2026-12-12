"""Authentication business logic.

Registration, login and refresh are implemented here so the HTTP layer stays
thin. Credentials, hashes and tokens are never logged.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from functools import lru_cache

from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.security import (
    REFRESH_TOKEN_TYPE,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    token_subject,
    verify_password,
)
from app.models.user import User
from app.models.auth_session import AuthSession
from app.repositories.auth_session import AuthSessionRepository, hash_token
from app.repositories.user import (
    EMAIL_ALREADY_REGISTERED_MESSAGE,
    UserRepository,
)
from app.schemas.auth import RegisterRequest

INVALID_CREDENTIALS_MESSAGE = "Incorrect email or password."
INACTIVE_ACCOUNT_MESSAGE = "This account is inactive. Please contact support."
INVALID_TOKEN_MESSAGE = "Invalid authentication token."


@lru_cache(maxsize=1)
def _dummy_password_hash() -> str:
    """A throwaway hash used to equalize login timing for unknown emails."""
    return hash_password("elderly-companion-timing-placeholder-1")


@dataclass(frozen=True, slots=True)
class TokenPair:
    """Issued credentials for an authenticated user."""

    access_token: str
    refresh_token: str
    expires_in: int


class AuthService:
    """Account and token operations backed by a SQLAlchemy session."""

    def __init__(self, session: Session, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._users = UserRepository(session)
        self._sessions = AuthSessionRepository(session)

    def _issue_tokens(self, user: User, session: AuthSession | None = None) -> TokenPair:
        now = datetime.now(tz=timezone.utc)
        refresh_token = create_refresh_token(user.id, settings=self._settings)
        expires_at = now + timedelta(minutes=self._settings.refresh_token_expire_minutes)
        if session is None:
            session = self._sessions.record(
                user.id,
                token_hash=hash_token(refresh_token),
                expires_at=expires_at,
            )
        else:
            self._sessions.rotate(session, token_hash=hash_token(refresh_token), expires_at=expires_at)
        tokens = TokenPair(
            access_token=create_access_token(user.id, settings=self._settings, session_id=session.id),
            refresh_token=refresh_token,
            expires_in=self._settings.access_token_expire_minutes * 60,
        )
        return tokens

    def register(self, payload: RegisterRequest) -> User:
        """Create an account without issuing a session before sign-in."""
        email = str(payload.email).strip().lower()
        if self._users.get_by_email(email) is not None:
            raise AppError(
                EMAIL_ALREADY_REGISTERED_MESSAGE,
                code="email_already_registered",
                status_code=409,
            )

        user = self._users.create(
            full_name=payload.full_name,
            email=email,
            hashed_password=hash_password(payload.password),
            preferred_language=payload.preferred_language,
        )
        return user

    def login(self, email: str, password: str) -> TokenPair:
        """Verify credentials and return tokens.

        Unknown emails and wrong passwords produce the same 401 response, and
        an unknown email still performs a hash verification so response timing
        does not reveal whether the account exists.
        """
        user = self._users.get_by_email(email)
        hashed_password = user.hashed_password if user is not None else _dummy_password_hash()
        password_matches = verify_password(password, hashed_password)

        if user is None or not password_matches:
            raise AppError(
                INVALID_CREDENTIALS_MESSAGE,
                code="invalid_credentials",
                status_code=401,
            )
        if not user.is_active:
            raise AppError(
                INACTIVE_ACCOUNT_MESSAGE,
                code="inactive_account",
                status_code=403,
            )
        return self._issue_tokens(user)

    def refresh(self, refresh_token: str) -> TokenPair:
        """Exchange a valid refresh token for a new token pair.

        Rotation is enforced: the presented refresh token must still have a live
        session record. A token that was already rotated (revoked) or that was
        never recorded is rejected, so a stolen refresh token cannot be replayed
        after its owner has refreshed.
        """
        payload = decode_token(
            refresh_token,
            REFRESH_TOKEN_TYPE,
            settings=self._settings,
        )
        user = self._users.get_by_id(token_subject(payload))
        if user is None or not user.is_active:
            raise AppError(INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401)
        previous = self._sessions.get_by_hash(hash_token(refresh_token), for_update=True)
        expiry = previous.expires_at if previous and previous.expires_at.tzinfo else previous.expires_at.replace(tzinfo=timezone.utc) if previous else None
        if previous is None or previous.revoked_at is not None or expiry <= datetime.now(tz=timezone.utc):
            raise AppError(INVALID_TOKEN_MESSAGE, code="invalid_token", status_code=401)
        return self._issue_tokens(user, session=previous)

    def logout(self, refresh_token: str) -> None:
        """Revoke the session identified by a presented refresh credential.

        Logout is idempotent so clients can safely call it with an expired or
        already-rotated token before clearing local storage.
        """
        session = self._sessions.get_by_hash(hash_token(refresh_token))
        if session is not None and session.revoked_at is None:
            self._sessions.revoke(session)
