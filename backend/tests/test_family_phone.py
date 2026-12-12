"""Family phone number validation and ownership guarantees."""

from uuid import UUID


def _headers(client, email: str) -> dict[str, str]:
    registered = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Family Test User",
            "email": email,
            "password": "SecurePass123",
            "preferred_language": "en",
        },
    )
    assert registered.status_code == 201, registered.text
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "SecurePass123"},
    )
    assert login.status_code == 200, login.text
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_family_phone_is_normalized_validated_and_owner_scoped(client):
    owner = _headers(client, "family-phone-owner@example.com")
    other = _headers(client, "family-phone-other@example.com")

    created = client.post(
        "/api/v1/family/contacts",
        headers=owner,
        json={
            "full_name": "Trusted family member",
            "relationship": "Daughter",
            "phone": "+91 (98765) 43210",
        },
    )
    assert created.status_code == 201, created.text
    contact = created.json()
    assert contact["phone"] == "+919876543210"

    invalid = client.post(
        "/api/v1/family/contacts",
        headers=owner,
        json={"full_name": "Invalid number", "phone": "+91 123"},
    )
    assert invalid.status_code == 422

    updated = client.patch(
        f"/api/v1/family/contacts/{contact['id']}",
        headers=owner,
        json={"phone": "+44 7700 900123"},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["phone"] == "+447700900123"

    contact_id = UUID(contact["id"])
    assert client.get(
        f"/api/v1/family/contacts/{contact_id}", headers=other
    ).status_code == 404
    assert client.patch(
        f"/api/v1/family/contacts/{contact_id}",
        headers=other,
        json={"phone": "+919111122233"},
    ).status_code == 404
    assert client.delete(
        f"/api/v1/family/contacts/{contact_id}", headers=other
    ).status_code == 404
