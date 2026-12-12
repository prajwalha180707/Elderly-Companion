"""Digital Services endpoints: public directory and private saved records."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.v1.endpoints.crud import build_owned_router
from app.db.session import get_db
from app.models.services import ServiceCategory
from app.schemas.services import (
    SavedServiceCreate,
    SavedServiceRead,
    ServiceApplicationCreate,
    ServiceApplicationRead,
    ServiceApplicationUpdate,
    ServiceCategoryRead,
    ServiceRead,
    ServiceLocale,
)
from app.services.services import SavedServiceService, ServiceApplicationService, ServiceCatalogService
from app.services.learning import localize_catalogue_record

router = APIRouter()

router.include_router(
    build_owned_router(
        prefix="/services/saved",
        tag="services",
        service_factory=SavedServiceService,
        create_schema=SavedServiceCreate,
        update_schema=None,
        read_schema=SavedServiceRead,
        label="saved services",
        create_label="a saved service",
    )
)
router.include_router(
    build_owned_router(
        prefix="/services/applications",
        tag="services",
        service_factory=ServiceApplicationService,
        create_schema=ServiceApplicationCreate,
        update_schema=ServiceApplicationUpdate,
        read_schema=ServiceApplicationRead,
        label="service applications",
        create_label="an application record",
    )
)


@router.get(
    "/services/categories",
    response_model=list[ServiceCategoryRead],
    summary="List service categories",
    tags=["services"],
)
def list_service_categories(
    locale: ServiceLocale = Query(default="en"), db: Session = Depends(get_db)
):
    categories = ServiceCatalogService(db).active_categories()
    return [
        {
            "id": category.id,
            "slug": category.slug,
            "sort_order": category.sort_order,
            **localize_catalogue_record(category, locale, ("title", "description")),
        }
        for category in categories
    ]


@router.get(
    "/services/directory",
    response_model=list[ServiceRead],
    summary="List active services",
    description=(
        "Only curated, active directory entries are returned. The directory is "
        "empty until verified services are added."
    ),
    tags=["services"],
)
def list_services(
    category_id: UUID | None = Query(default=None),
    locale: ServiceLocale = Query(default="en"),
    db: Session = Depends(get_db),
):
    services = ServiceCatalogService(db).active_services(category_id)
    return [
        {
            "id": service.id,
            "category_id": service.category_id,
            "slug": service.slug,
            "official_url": service.official_url,
            "is_verified": service.is_verified,
            "verified_at": service.verified_at,
            "is_active": service.is_active,
            **localize_catalogue_record(service, locale, ("name", "description", "provider")),
        }
        for service in services
    ]


__all__ = ["router"]
