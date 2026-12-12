"""Factory for authenticated CRUD routers over user-owned resources."""

from fastapi import APIRouter, Depends, Query, Response, status
from pydantic import BaseModel
from uuid import UUID
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.owned import OwnedService

AUTH_RESPONSES = {401: {"description": "Missing, invalid or expired token"}}
NOT_FOUND_RESPONSE = {404: {"description": "Not found or owned by another account"}}


def build_owned_router(
    *,
    prefix: str,
    tag: str,
    service_factory,
    create_schema: type[BaseModel] | None,
    update_schema: type[BaseModel] | None,
    read_schema: type[BaseModel],
    label: str,
    create_label: str | None = None,
) -> APIRouter:
    """Build list/create/read/update/delete routes for one owned resource.

    Every route resolves the current user from the bearer token and passes only
    that user's id to the service. Resource identifiers from other accounts are
    reported as 404, never exposed.
    """
    router = APIRouter(prefix=prefix, tags=[tag])

    @router.get(
        "",
        response_model=list[read_schema],
        summary=f"List {label}",
        responses={**AUTH_RESPONSES},
    )
    def list_resources(
        limit: int = Query(default=100, ge=1, le=200),
        offset: int = Query(default=0, ge=0),
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ):
        service: OwnedService = service_factory(db)
        return service.list(current_user.id, limit=limit, offset=offset)

    @router.get(
        "/{resource_id}",
        response_model=read_schema,
        summary=f"Get one {label}",
        responses={**AUTH_RESPONSES, **NOT_FOUND_RESPONSE},
    )
    def read_resource(
        resource_id: UUID,
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ):
        service: OwnedService = service_factory(db)
        return service.get(current_user.id, resource_id)

    if create_schema is not None:

        @router.post(
            "",
            response_model=read_schema,
            status_code=status.HTTP_201_CREATED,
            summary=f"Create {create_label or label}",
            responses={**AUTH_RESPONSES, 409: {"description": "Duplicate record"}},
        )
        def create_resource(
            payload: create_schema,
            current_user: User = Depends(get_current_user),
            db: Session = Depends(get_db),
        ):
            service: OwnedService = service_factory(db)
            return service.create(current_user.id, payload)

    if update_schema is not None:

        @router.patch(
            "/{resource_id}",
            response_model=read_schema,
            summary=f"Update {label}",
            responses={
                **AUTH_RESPONSES,
                **NOT_FOUND_RESPONSE,
                422: {"description": "Invalid or empty update"},
            },
        )
        def update_resource(
            resource_id: UUID,
            payload: update_schema,
            current_user: User = Depends(get_current_user),
            db: Session = Depends(get_db),
        ):
            service: OwnedService = service_factory(db)
            return service.update(current_user.id, resource_id, payload)

    @router.delete(
        "/{resource_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary=f"Delete {label}",
        responses={**AUTH_RESPONSES, **NOT_FOUND_RESPONSE},
    )
    def delete_resource(
        resource_id: UUID,
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> Response:
        service: OwnedService = service_factory(db)
        service.delete(current_user.id, resource_id)
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    return router


__all__ = ["AUTH_RESPONSES", "NOT_FOUND_RESPONSE", "build_owned_router"]
