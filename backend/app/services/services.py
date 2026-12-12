"""Digital Services: saved services and honest application records."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.exceptions import AppError
from app.models.services import SavedService, Service, ServiceApplication, ServiceCategory
from app.services.owned import OwnedService

#: Statuses a client may set. Anything beyond a draft needs a verified
#: external integration that does not exist in this milestone.
CLIENT_MUTABLE_STATUSES = {"draft", "cancelled"}


class SavedServiceService(OwnedService[SavedService]):
    model = SavedService
    order_by = "saved_at"

    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        service = self.session.get(Service, values.get("service_id"))
        if service is None or not service.is_active:
            raise AppError(
                "This service is not available.",
                code="invalid_reference",
                status_code=422,
            )


class ServiceApplicationService(OwnedService[ServiceApplication]):
    model = ServiceApplication

    def create(self, user_id: UUID, payload: BaseModel) -> ServiceApplication:
        values = payload.model_dump(exclude_unset=True)
        service_id = values.get("service_id")
        if service_id is not None:
            service = self.session.get(Service, service_id)
            if service is None or not service.is_active:
                raise AppError(
                    "This service is not available.",
                    code="invalid_reference",
                    status_code=422,
                )
        # A new record is always a draft. Submission is never claimed without
        # confirmation from a real integration.
        values.update(status="draft", submitted_at=None)
        return self.repository.create(user_id, values)

    def validate_update(
        self, user_id: UUID, record: ServiceApplication, values: dict[str, Any]
    ) -> None:
        if record.status not in CLIENT_MUTABLE_STATUSES:
            raise AppError(
                "This application is locked because an external service is handling it.",
                code="application_locked",
                status_code=409,
            )
        if "status" in values and values["status"] not in CLIENT_MUTABLE_STATUSES:
            raise AppError(
                "An application cannot be marked submitted without confirmation "
                "from the official service.",
                code="submission_not_confirmed",
                status_code=422,
            )
        values.pop("submitted_at", None)


class ServiceCatalogService:
    """Read-only access to the curated service directory."""

    def __init__(self, session) -> None:
        self._session = session

    def active_categories(self) -> list[ServiceCategory]:
        query = (select(ServiceCategory).options(selectinload(ServiceCategory.translations))
                 .where(ServiceCategory.is_active.is_(True)).order_by(ServiceCategory.sort_order.asc()))
        return list(self._session.scalars(query).all())

    def active_services(self, category_id: UUID | None = None) -> list[Service]:
        query = select(Service).options(selectinload(Service.translations)).where(Service.is_active.is_(True))
        if category_id is not None:
            query = query.where(Service.category_id == category_id)
        return list(
            self._session.scalars(query.order_by(Service.name.asc())).all()
        )


__all__ = [
    "CLIENT_MUTABLE_STATUSES",
    "SavedServiceService",
    "ServiceApplicationService",
    "ServiceCatalogService",
]
