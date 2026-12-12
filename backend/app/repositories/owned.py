"""Generic persistence for private, user-owned records.

Every query filters on ``user_id``. A record that exists but belongs to another
account is reported as "not found", so an attacker cannot probe identifiers to
learn whether someone else's data exists.
"""

from __future__ import annotations

from collections.abc import Sequence
from typing import Any, Generic, TypeVar
from uuid import UUID

from sqlalchemy import Select, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.db.base import Base

ModelT = TypeVar("ModelT", bound=Base)

NOT_FOUND_MESSAGE = "This record was not found."
DUPLICATE_MESSAGE = "A record with these details already exists."


class OwnedRepository(Generic[ModelT]):
    """CRUD helpers for a model that has a ``user_id`` column."""

    def __init__(self, session: Session, model: type[ModelT]) -> None:
        self._session = session
        self._model = model

    @property
    def session(self) -> Session:
        return self._session

    def _base_query(self, user_id: UUID) -> Select[tuple[ModelT]]:
        return select(self._model).where(self._model.user_id == user_id)  # type: ignore[attr-defined]

    def list_for_user(
        self,
        user_id: UUID,
        *,
        order_by: str = "created_at",
        descending: bool = True,
        limit: int = 100,
        offset: int = 0,
    ) -> Sequence[ModelT]:
        column = getattr(self._model, order_by)
        query = self._base_query(user_id).order_by(column.desc() if descending else column.asc())
        return self._session.scalars(query.limit(limit).offset(offset)).all()

    def get_for_user(self, user_id: UUID, resource_id: UUID) -> ModelT | None:
        query = self._base_query(user_id).where(self._model.id == resource_id)  # type: ignore[attr-defined]
        return self._session.scalar(query)

    def require_for_user(self, user_id: UUID, resource_id: UUID) -> ModelT:
        record = self.get_for_user(user_id, resource_id)
        if record is None:
            raise AppError(NOT_FOUND_MESSAGE, code="not_found", status_code=404)
        return record

    def create(self, user_id: UUID, values: dict[str, Any]) -> ModelT:
        record = self._model(user_id=user_id, **values)
        self._session.add(record)
        self._commit()
        self._session.refresh(record)
        return record

    def update(self, record: ModelT, values: dict[str, Any]) -> ModelT:
        for field, value in values.items():
            setattr(record, field, value)
        self._commit()
        self._session.refresh(record)
        return record

    def delete(self, record: ModelT) -> None:
        self._session.delete(record)
        self._commit()

    def _commit(self) -> None:
        try:
            self._session.commit()
        except IntegrityError as exc:
            self._session.rollback()
            raise AppError(DUPLICATE_MESSAGE, code="duplicate_record", status_code=409) from exc


class PublicCatalogRepository(Generic[ModelT]):
    """Read-only access to shared catalogue content (no ownership filter)."""

    def __init__(self, session: Session, model: type[ModelT]) -> None:
        self._session = session
        self._model = model

    def list(
        self,
        *,
        where: list[Any] | None = None,
        order_by: str = "sort_order",
        limit: int = 200,
        offset: int = 0,
    ) -> Sequence[ModelT]:
        column = getattr(self._model, order_by)
        query = select(self._model)
        for condition in where or []:
            query = query.where(condition)
        return self._session.scalars(
            query.order_by(column.asc()).limit(limit).offset(offset)
        ).all()

    def get(self, resource_id: UUID) -> ModelT | None:
        return self._session.get(self._model, resource_id)


__all__ = ["DUPLICATE_MESSAGE", "NOT_FOUND_MESSAGE", "OwnedRepository", "PublicCatalogRepository"]
