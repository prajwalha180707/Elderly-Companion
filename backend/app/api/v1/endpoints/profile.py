"""Profile and accessibility preference endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.profile import (
    PreferenceResponse,
    PreferenceUpdate,
    ProfileResponse,
    ProfileUpdate,
)
from app.services.profile import ProfileService

router = APIRouter(prefix="/profile", tags=["profile"])

AUTH_RESPONSES = {401: {"description": "Missing, invalid or expired token"}}


@router.get(
    "",
    response_model=ProfileResponse,
    summary="Read my profile",
    description=(
        "Returns the authenticated account's own details. Age is calculated "
        "from date of birth and is never stored separately."
    ),
    responses=AUTH_RESPONSES,
)
def read_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    return ProfileService(db).get_profile(current_user)


@router.patch(
    "",
    response_model=ProfileResponse,
    summary="Update my profile",
    description=(
        "Updates only the fields supplied. Date of birth is the single source "
        "of truth for age."
    ),
    responses={**AUTH_RESPONSES, 422: {"description": "Invalid profile details"}},
)
def update_profile(
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    return ProfileService(db).update_profile(current_user, payload)


@router.get(
    "/preferences",
    response_model=PreferenceResponse,
    summary="Read my accessibility preferences",
    responses=AUTH_RESPONSES,
)
def read_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PreferenceResponse:
    return ProfileService(db).get_preferences(current_user)


@router.patch(
    "/preferences",
    response_model=PreferenceResponse,
    summary="Update my accessibility preferences",
    responses={**AUTH_RESPONSES, 422: {"description": "Invalid preference value"}},
)
def update_preferences(
    payload: PreferenceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PreferenceResponse:
    return ProfileService(db).update_preferences(current_user, payload)


@router.delete(
    "/preferences",
    status_code=status.HTTP_405_METHOD_NOT_ALLOWED,
    include_in_schema=False,
)
def preferences_cannot_be_deleted() -> None:
    """Preferences always exist; they are reset, never deleted."""
    from app.core.exceptions import AppError

    raise AppError(
        "Preferences cannot be deleted. Update them instead.",
        code="preferences_not_deletable",
        status_code=405,
    )


__all__ = ["router"]
