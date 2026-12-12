"""Digital Services catalogue translation API coverage."""

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Service, ServiceCategory, ServiceCategoryTranslation, ServiceTranslation, User

AUTH = "/api/v1/auth"


def _admin_headers(client: TestClient, db_session: Session) -> dict[str, str]:
    email = "service-translations-admin@example.com"
    registered = client.post(
        f"{AUTH}/register",
        json={
            "full_name": "Service Admin",
            "email": email,
            "password": "SecurePass123",
            "preferred_language": "en",
        },
    )
    assert registered.status_code == 201
    user = db_session.scalar(select(User).where(User.email == email))
    assert user is not None
    user.is_admin = True
    db_session.commit()
    login = client.post(
        f"{AUTH}/login",
        json={"email": email, "password": "SecurePass123"},
    )
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_admin_service_translations_are_returned_for_each_supported_locale(
    client: TestClient, db_session: Session
) -> None:
    headers = _admin_headers(client, db_session)
    localized_categories = {
        "en": {"title": "Public services", "description": "Government information"},
        "hi": {"title": "जन सेवाएँ", "description": "सरकारी जानकारी"},
        "kn": {"title": "ಸಾರ್ವಜನಿಕ ಸೇವೆಗಳು", "description": "ಸರ್ಕಾರಿ ಮಾಹಿತಿ"},
    }
    localized_services = {
        "en": {
            "name": "Citizen portal",
            "description": "Official online services",
            "provider": "Government",
        },
        "hi": {
            "name": "नागरिक पोर्टल",
            "description": "आधिकारिक ऑनलाइन सेवाएँ",
            "provider": "सरकार",
        },
        "kn": {
            "name": "ನಾಗರಿಕ ಪೋರ್ಟಲ್",
            "description": "ಅಧಿಕೃತ ಆನ್‌ಲೈನ್ ಸೇವೆಗಳು",
            "provider": "ಸರ್ಕಾರ",
        },
    }
    category_response = client.post(
        "/api/v1/admin/services/categories",
        headers=headers,
        json={
            "slug": "public-services",
            "title": "Public services",
            "is_active": True,
            "translations": localized_categories,
        },
    )
    assert category_response.status_code == 201, category_response.text
    category_id = category_response.json()["id"]

    service_response = client.post(
        "/api/v1/admin/services",
        headers=headers,
        json={
            "category_id": category_id,
            "slug": "citizen-portal",
            "name": "Citizen portal",
            "official_url": "https://example.gov.in/",
            "is_verified": True,
            "is_active": True,
            "translations": localized_services,
        },
    )
    assert service_response.status_code == 201, service_response.text

    for locale in ("en", "hi", "kn"):
        category = client.get(f"/api/v1/services/categories?locale={locale}").json()[0]
        service = client.get(f"/api/v1/services/directory?locale={locale}").json()[0]
        assert category["title"] == localized_categories[locale]["title"]
        assert category["description"] == localized_categories[locale]["description"]
        assert category["requested_locale"] == category["resolved_locale"] == locale
        assert category["is_fallback"] is False
        assert service["name"] == localized_services[locale]["name"]
        assert service["description"] == localized_services[locale]["description"]
        assert service["provider"] == localized_services[locale]["provider"]
        assert service["requested_locale"] == service["resolved_locale"] == locale
        assert service["is_fallback"] is False


def test_service_directory_falls_back_to_english_then_canonical_text(
    client: TestClient, db_session: Session
) -> None:
    english_category = ServiceCategory(
        slug="english-fallback",
        title="English category",
        translations=[
            ServiceCategoryTranslation(
                locale="en",
                title="Translated English category",
                description="English category description",
            )
        ],
    )
    canonical_category = ServiceCategory(
        slug="canonical-only",
        title="Canonical category",
        description="Canonical category description",
    )
    db_session.add_all([english_category, canonical_category])
    db_session.flush()
    db_session.add_all(
        [
            Service(
                category_id=english_category.id,
                slug="english-service",
                name="Canonical service name",
                official_url="https://example.gov.in/english",
                is_active=True,
                translations=[
                    ServiceTranslation(
                        locale="en",
                        name="Translated English service",
                        description="English service description",
                    )
                ],
            ),
            Service(
                category_id=canonical_category.id,
                slug="canonical-service",
                name="Canonical service",
                description="Canonical service description",
                official_url="https://example.gov.in/canonical",
                is_active=True,
            ),
        ]
    )
    db_session.commit()

    categories = {
        item["slug"]: item
        for item in client.get("/api/v1/services/categories?locale=kn").json()
    }
    services = {
        item["slug"]: item
        for item in client.get("/api/v1/services/directory?locale=kn").json()
    }
    assert categories["english-fallback"]["title"] == "Translated English category"
    assert categories["english-fallback"]["resolved_locale"] == "en"
    assert categories["english-fallback"]["is_fallback"] is True
    assert categories["canonical-only"]["title"] == "Canonical category"
    assert categories["canonical-only"]["resolved_locale"] is None
    assert categories["canonical-only"]["is_fallback"] is True
    assert services["english-service"]["name"] == "Translated English service"
    assert services["english-service"]["resolved_locale"] == "en"
    assert services["english-service"]["is_fallback"] is True
    assert services["canonical-service"]["name"] == "Canonical service"
    assert services["canonical-service"]["resolved_locale"] is None
    assert services["canonical-service"]["is_fallback"] is True
    assert client.get("/api/v1/services/directory?locale=fr").status_code == 422
