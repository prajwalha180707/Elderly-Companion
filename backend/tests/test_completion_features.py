from app.ai.provider import ProviderReply
from app.api.deps import get_chat_provider
from app.models.user import User
from app.models.family import FamilyInvitation
from sqlalchemy import select
from datetime import datetime, timedelta, timezone
from uuid import UUID


def account(client, email: str) -> dict[str, str]:
    registered = client.post("/api/v1/auth/register", json={
        "full_name": "Feature Test User", "email": email, "password": "SecurePass123", "preferred_language": "en"
    })
    assert registered.status_code == 201, registered.text
    token = client.post("/api/v1/auth/login", json={"email": email, "password": "SecurePass123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_administration_requires_promoted_account(client, db_session):
    headers = account(client, "admin-check@example.com")
    assert client.get("/api/v1/admin/learning/categories", headers=headers).status_code == 403
    user = db_session.scalar(select(User).where(User.email == "admin-check@example.com"))
    user.is_admin = True
    db_session.commit()
    assert client.get("/api/v1/admin/learning/categories", headers=headers).status_code == 200


def test_admin_drafts_are_hidden_and_publish_requires_all_locales(client, db_session):
    headers = account(client, "content-admin@example.com")
    db_session.scalar(select(User).where(User.email == "content-admin@example.com")).is_admin = True
    db_session.commit()
    category_payload = {
        "slug": "phone-basics", "title": "Phone basics", "is_active": True,
        "translations": {locale: {"title": f"Title {locale}"} for locale in ("en", "hi", "kn")},
    }
    category = client.post("/api/v1/admin/learning/categories", headers=headers, json=category_payload)
    assert category.status_code == 201, category.text
    course_payload = {
        "category_id": category.json()["id"], "slug": "safe-phone", "title": "Safe phone",
        "is_published": False, "translations": {"en": {"title": "Safe phone"}},
    }
    course = client.post("/api/v1/admin/learning/courses", headers=headers, json=course_payload)
    assert course.status_code == 201, course.text
    assert client.get("/api/v1/learning/courses").json() == []
    course_payload["is_published"] = True
    rejected = client.put(f"/api/v1/admin/learning/courses/{course.json()['id']}", headers=headers, json=course_payload)
    assert rejected.status_code == 422
    course_payload["translations"] = {locale: {"title": f"Safe phone {locale}"} for locale in ("en", "hi", "kn")}
    published = client.put(f"/api/v1/admin/learning/courses/{course.json()['id']}", headers=headers, json=course_payload)
    assert published.status_code == 200, published.text
    assert len(client.get("/api/v1/learning/courses?locale=kn").json()) == 1


def test_care_routines_wellness_and_history_are_owner_scoped(client):
    owner = account(client, "care-owner@example.com")
    other = account(client, "care-other@example.com")
    routine = client.post("/api/v1/care/routines", headers=owner, json={"title": "Morning walk", "scheduled_time": "08:00", "frequency": "daily"})
    assert routine.status_code == 201, routine.text
    event = client.post("/api/v1/care/events", headers=owner, json={"event_type": "routine_done", "resource_id": routine.json()["id"]})
    assert event.status_code == 201, event.text
    assert client.get("/api/v1/care/events", headers=owner).json()[0]["event_type"] == "routine_done"
    assert client.get("/api/v1/care/routines", headers=other).json() == []
    checkin = client.post("/api/v1/care/wellness", headers=owner, json={"mood": "okay", "note": "Personal note"})
    assert checkin.status_code == 201, checkin.text
    assert client.get("/api/v1/care/wellness", headers=other).json() == []


def test_invitation_is_email_bound_and_shared_data_requires_consent(client):
    owner = account(client, "elder@example.com")
    family = account(client, "family@example.com")
    contact = client.post("/api/v1/family/contacts", headers=owner, json={"full_name": "Trusted family", "email": "family@example.com"})
    invite = client.post("/api/v1/family/invitations", headers=owner, json={"invited_email": "family@example.com", "contact_id": contact.json()["id"]})
    assert invite.status_code == 201, invite.text
    token = invite.json()["invitation_token"]
    accepted = client.post("/api/v1/family/invitations/accept", headers=family, json={"invitation_token": token})
    assert accepted.status_code == 200, accepted.text
    owner_id = client.get("/api/v1/profile", headers=owner).json()["user_id"]
    assert client.get(f"/api/v1/family/shared/{owner_id}/wellness", headers=family).status_code == 404
    permission = client.post("/api/v1/family/permissions", headers=owner, json={"contact_id": contact.json()["id"], "permission": "wellness", "is_granted": True})
    assert permission.status_code == 201, permission.text
    client.post("/api/v1/care/wellness", headers=owner, json={"mood": "good"})
    shared = client.get(f"/api/v1/family/shared/{owner_id}/wellness", headers=family)
    assert shared.status_code == 200 and len(shared.json()) == 1
    care_permission = client.post("/api/v1/family/permissions", headers=owner, json={"contact_id": contact.json()["id"], "permission": "care", "is_granted": True})
    assert care_permission.status_code == 201
    shared_care = client.get(f"/api/v1/family/shared/{owner_id}/care", headers=family)
    assert shared_care.status_code == 200 and shared_care.json() == {"medications": [], "appointments": []}
    assert client.patch(f"/api/v1/family/permissions/{care_permission.json()['id']}", headers=owner, json={"is_granted": False}).status_code == 200
    assert client.get(f"/api/v1/family/shared/{owner_id}/care", headers=family).status_code == 404


class _Provider:
    name = "test"
    async def complete(self, messages, *, max_output_tokens, temperature):
        return ProviderReply(text="Open settings and choose language.", model="test-model")


def test_authenticated_ai_chat_persists_turn_and_guest_stays_ephemeral(client, app):
    app.dependency_overrides[get_chat_provider] = lambda: _Provider()
    headers = account(client, "ai-saved@example.com")
    response = client.post("/api/v1/ai/chat", headers=headers, json={"message": "How do I change language?", "language": "en"})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["persisted"] is True
    saved = client.get(f"/api/v1/conversations/{body['conversation_id']}/messages", headers=headers)
    assert saved.status_code == 200 and [item["role"] for item in saved.json()] == ["user", "assistant"]
    guest = client.post("/api/v1/ai/chat", json={"message": "How do I change language?", "language": "en"})
    assert guest.status_code == 200 and guest.json()["persisted"] is False


def test_family_invitation_expiry_and_cancellation(client, db_session):
    owner = account(client, "invite-lifecycle-owner@example.com")
    contact = client.post("/api/v1/family/contacts", headers=owner, json={"full_name": "Family", "email": "person@example.com"}).json()
    invite = client.post("/api/v1/family/invitations", headers=owner, json={"invited_email": "person@example.com", "contact_id": contact["id"]}).json()
    cancelled = client.post(f"/api/v1/family/invitations/{invite['id']}/cancel", headers=owner)
    assert cancelled.status_code == 200 and cancelled.json()["status"] == "revoked"
    expired = client.post("/api/v1/family/invitations", headers=owner, json={"invited_email": "person@example.com", "contact_id": contact["id"]}).json()
    row = db_session.get(FamilyInvitation, UUID(expired["id"]))
    row.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db_session.commit()
    family = account(client, "person@example.com")
    response = client.post("/api/v1/family/invitations/accept", headers=family, json={"invitation_token": expired["invitation_token"]})
    assert response.status_code == 410
    assert db_session.get(FamilyInvitation, row.id).status == "expired"


def test_assistance_requests_require_explicit_consent_and_are_scoped(client):
    owner = account(client, "request-owner@example.com")
    family = account(client, "request-family@example.com")
    other = account(client, "request-other@example.com")
    request = client.post("/api/v1/family/assistance-requests", headers=owner, json={"title": "Help with a phone call", "details": "Please call after 5 PM"})
    assert request.status_code == 201, request.text
    owner_id = request.json()["user_id"]
    assert client.get(f"/api/v1/family/shared/{owner_id}/requests", headers=family).status_code == 404
    contact = client.post("/api/v1/family/contacts", headers=owner, json={"full_name": "Family", "email": "request-family@example.com"}).json()
    invitation = client.post("/api/v1/family/invitations", headers=owner, json={"invited_email": "request-family@example.com", "contact_id": contact["id"]}).json()
    assert client.post("/api/v1/family/invitations/accept", headers=family, json={"invitation_token": invitation["invitation_token"]}).status_code == 200
    permission = client.post("/api/v1/family/permissions", headers=owner, json={"contact_id": contact["id"], "permission": "requests", "is_granted": True})
    assert permission.status_code == 201
    shared = client.get(f"/api/v1/family/shared/{owner_id}/requests", headers=family)
    assert shared.status_code == 200 and [item["id"] for item in shared.json()] == [request.json()["id"]]
    assert client.get(f"/api/v1/family/shared/{owner_id}/requests", headers=other).status_code == 404
    accepted = client.patch(f"/api/v1/family/shared/{owner_id}/requests/{request.json()['id']}", headers=family, json={"status": "accepted"})
    assert accepted.status_code == 200 and accepted.json()["status"] == "accepted"
    cancelled = client.post(f"/api/v1/family/assistance-requests/{request.json()['id']}/cancel", headers=owner)
    assert cancelled.status_code == 200 and cancelled.json()["status"] == "cancelled"


def test_routine_update_delete_and_completion_history_is_owner_scoped(client):
    owner = account(client, "routine-crud-owner@example.com")
    stranger = account(client, "routine-crud-stranger@example.com")
    routine = client.post("/api/v1/care/routines", headers=owner, json={"title": "Read", "scheduled_time": "09:00", "frequency": "daily"}).json()
    updated = client.patch(f"/api/v1/care/routines/{routine['id']}", headers=owner, json={"scheduled_time": "09:30"})
    assert updated.status_code == 200 and updated.json()["scheduled_time"] == "09:30"
    assert client.patch(f"/api/v1/care/routines/{routine['id']}", headers=stranger, json={"title": "Changed"}).status_code == 404
    assert client.post("/api/v1/care/events", headers=stranger, json={"event_type": "routine_done", "resource_id": routine["id"]}).status_code == 404
    assert client.post("/api/v1/care/events", headers=owner, json={"event_type": "routine_done", "resource_id": routine["id"]}).status_code == 201
    assert client.delete(f"/api/v1/care/routines/{routine['id']}", headers=owner).status_code == 204
    assert len(client.get("/api/v1/care/events", headers=owner).json()) == 1
