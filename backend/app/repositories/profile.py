"""Profile and preference persistence."""

from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.preferences import UserPreference
from app.models.profile import UserProfile


class ProfileRepository:
    """Reads and writes the one-to-one profile and preference rows."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_profile(self, user_id: UUID) -> UserProfile | None:
        return self._session.scalar(select(UserProfile).where(UserProfile.user_id == user_id))

    def get_preferences(self, user_id: UUID) -> UserPreference | None:
        return self._session.scalar(
            select(UserPreference).where(UserPreference.user_id == user_id)
        )

    def get_or_create_profile(self, user_id: UUID) -> UserProfile:
        profile = self.get_profile(user_id)
        if profile is not None:
            return profile
        profile = UserProfile(user_id=user_id)
        self._session.add(profile)
        try:
            self._session.commit()
        except IntegrityError:
            # Another worker created the row first; use the existing one.
            self._session.rollback()
            existing = self.get_profile(user_id)
            if existing is None:  # pragma: no cover - defensive
                raise
            return existing
        self._session.refresh(profile)
        return profile

    def get_or_create_preferences(self, user_id: UUID) -> UserPreference:
        preferences = self.get_preferences(user_id)
        if preferences is not None:
            return preferences
        preferences = UserPreference(user_id=user_id)
        self._session.add(preferences)
        try:
            self._session.commit()
        except IntegrityError:
            self._session.rollback()
            existing = self.get_preferences(user_id)
            if existing is None:  # pragma: no cover - defensive
                raise
            return existing
        self._session.refresh(preferences)
        return preferences

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()

    def refresh(self, instance: object) -> None:
        self._session.refresh(instance)


__all__ = ["ProfileRepository"]
