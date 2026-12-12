"""Profile and accessibility preference business logic."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.user import User
from app.repositories.profile import ProfileRepository
from app.schemas.profile import PreferenceResponse, ProfileResponse, ProfileUpdate


class ProfileService:
    """Reads and updates the account holder's own profile only."""

    def __init__(self, session: Session) -> None:
        self._repository = ProfileRepository(session)

    def get_profile(self, user: User) -> ProfileResponse:
        profile = self._repository.get_or_create_profile(user.id)
        return self._to_response(user, profile)

    def update_profile(self, user: User, payload: ProfileUpdate) -> ProfileResponse:
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise AppError(
                "Provide at least one field to update.",
                code="empty_update",
                status_code=422,
            )

        profile = self._repository.get_or_create_profile(user.id)
        if "full_name" in values:
            user.full_name = values.pop("full_name")
        if "preferred_language" in values:
            user.preferred_language = values.pop("preferred_language")
        for field in ("date_of_birth", "gender", "phone"):
            if field in values:
                setattr(profile, field, values.pop(field))

        try:
            self._repository.commit()
        except IntegrityError as exc:  # pragma: no cover - defensive
            self._repository.rollback()
            raise AppError(
                "The profile could not be saved.",
                code="profile_update_failed",
                status_code=409,
            ) from exc

        self._repository.refresh(user)
        self._repository.refresh(profile)
        return self._to_response(user, profile)

    def get_preferences(self, user: User) -> PreferenceResponse:
        preferences = self._repository.get_or_create_preferences(user.id)
        return PreferenceResponse.model_validate(preferences)

    def update_preferences(self, user: User, payload) -> PreferenceResponse:
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise AppError(
                "Provide at least one preference to update.",
                code="empty_update",
                status_code=422,
            )
        preferences = self._repository.get_or_create_preferences(user.id)
        for field, value in values.items():
            setattr(preferences, field, value)
        self._repository.commit()
        self._repository.refresh(preferences)
        return PreferenceResponse.model_validate(preferences)

    @staticmethod
    def _to_response(user: User, profile) -> ProfileResponse:
        updated_at: datetime = profile.updated_at or user.updated_at
        if user.updated_at and profile.updated_at:
            updated_at = max(user.updated_at, profile.updated_at)
        return ProfileResponse(
            user_id=user.id,
            full_name=user.full_name,
            email=user.email,
            is_admin=user.is_admin,
            preferred_language=user.preferred_language,
            date_of_birth=profile.date_of_birth,
            age=profile.age,
            gender=profile.gender,
            phone=profile.phone,
            created_at=user.created_at,
            updated_at=updated_at,
        )


__all__ = ["ProfileService"]
