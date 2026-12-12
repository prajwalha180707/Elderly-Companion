"""Database access for user accounts.

Repositories own SQLAlchemy queries and transaction boundaries; they raise
:class:`AppError` for expected failures so services and routes stay free of
driver-specific exception handling.
"""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.preferences import UserPreference
from app.models.profile import UserProfile
from app.models.user import User

EMAIL_ALREADY_REGISTERED_MESSAGE = "An account with this email address already exists."


class UserRepository:
    """Persistence operations for :class:`~app.models.user.User`."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_id(self, user_id: UUID) -> User | None:
        """Return the user with ``user_id`` or None."""
        return self._session.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        """Return the user with ``email``, compared case-insensitively."""
        normalized = email.strip().lower()
        if not normalized:
            return None
        return self._session.scalar(select(User).where(User.email == normalized))

    def create(
        self,
        *,
        full_name: str,
        email: str,
        hashed_password: str,
        preferred_language: str = "en",
    ) -> User:
        """Insert a new user and return it.

        The unique index on ``email`` is the final authority for duplicates:
        a racing insert raises ``IntegrityError``, which is translated into a
        409 ``email_already_registered`` error after rolling back.
        """
        user = User(
            full_name=full_name.strip(),
            email=email.strip().lower(),
            hashed_password=hashed_password,
            preferred_language=preferred_language,
        )
        # Empty profile and default accessibility preferences are created with
        # the account. No personal details are invented: every optional field
        # starts empty and the user fills it in.
        user.profile = UserProfile()
        user.preferences = UserPreference()
        self._session.add(user)
        try:
            self._session.commit()
        except IntegrityError as exc:
            self._session.rollback()
            raise AppError(
                EMAIL_ALREADY_REGISTERED_MESSAGE,
                code="email_already_registered",
                status_code=409,
            ) from exc
        self._session.refresh(user)
        return user
