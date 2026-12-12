"""Generic business layer for user-owned CRUD resources.

Routes stay thin: they authenticate, validate the payload with Pydantic and
delegate here. Subclasses add domain rules such as "this doctor must belong to
the same user" or "a submitted application needs a real integration".
"""

from __future__ import annotations

from collections.abc import Sequence
from typing import Any, Generic, TypeVar
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.db.base import Base
from app.repositories.owned import OwnedRepository

ModelT = TypeVar("ModelT", bound=Base)


class OwnedService(Generic[ModelT]):
    """CRUD with ownership enforced by the repository."""

    model: type[ModelT]
    order_by: str = "created_at"
    descending: bool = True

    def __init__(self, session: Session) -> None:
        self.session = session
        self.repository = OwnedRepository(session, self.model)

    def list(self, user_id: UUID, *, limit: int = 100, offset: int = 0) -> Sequence[ModelT]:
        return self.repository.list_for_user(
            user_id,
            order_by=self.order_by,
            descending=self.descending,
            limit=limit,
            offset=offset,
        )

    def get(self, user_id: UUID, resource_id: UUID) -> ModelT:
        return self.repository.require_for_user(user_id, resource_id)

    def create(self, user_id: UUID, payload: BaseModel) -> ModelT:
        values = payload.model_dump(exclude_unset=True)
        self.validate_create(user_id, values)
        return self.repository.create(user_id, values)

    def update(self, user_id: UUID, resource_id: UUID, payload: BaseModel) -> ModelT:
        record = self.get(user_id, resource_id)
        values = payload.model_dump(exclude_unset=True)
        if not values:
            raise AppError(
                "Provide at least one field to update.",
                code="empty_update",
                status_code=422,
            )
        self.validate_update(user_id, record, values)
        return self.repository.update(record, values)

    def delete(self, user_id: UUID, resource_id: UUID) -> None:
        record = self.get(user_id, resource_id)
        self.validate_delete(user_id, record)
        self.repository.delete(record)

    # Hooks ---------------------------------------------------------------
    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        """Raise AppError when related data is missing or not owned."""

    def validate_update(
        self, user_id: UUID, record: ModelT, values: dict[str, Any]
    ) -> None:
        """Raise AppError when an update would break a domain rule."""

    def validate_delete(self, user_id: UUID, record: ModelT) -> None:
        """Raise AppError when a record may not be deleted."""


def require_owned_related(
    session: Session,
    model: type[Base],
    user_id: UUID,
    resource_id: UUID | None,
    *,
    label: str,
) -> None:
    """Ensure an optional foreign key points at one of the user's own rows."""
    if resource_id is None:
        return
    record = session.get(model, resource_id)
    if record is None or getattr(record, "user_id", None) != user_id:
        raise AppError(
            f"{label} was not found.",
            code="invalid_reference",
            status_code=422,
        )


__all__ = ["OwnedService", "require_owned_related"]
