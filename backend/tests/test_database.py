"""Database foundation tests: relationships, ownership, CRUD and privacy.

All tests run against isolated in-memory SQLite. PostgreSQL-specific behaviour
(server defaults, native UUID types, migration SQL) is not exercised here.
"""

from __future__ import annotations

from datetime import date, timedelta
from uuid import UUID, uuid4

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Appointment,
    CareReminder,
    Conversation,
    ConversationMessage,
    Course,
    CourseEnrolment,
    Doctor,
    FamilyContact,
    LearningCategory,
    Lesson,
    LessonProgress,
    MedicalDocument,
    PracticeAttempt,
    PracticeSimulation,
    Service,
    ServiceCategory,
    User,
    UserPreference,
    UserProfile,
)

AUTH = "/api/v1/auth"
PASSWORD = "Namaskara1"


def register_and_login(
    client: TestClient,
    *,
    name: str = "Kamala Devi",
    email: str = "kamala@example.com",
) -> tuple[str, UUID]:
    register = client.post(
        f"{AUTH}/register",
        json={
            "full_name": name,
            "email": email,
            "password": PASSWORD,
            "preferred_language": "en",
        },
    )
    assert register.status_code == 201, register.text
    user_id = UUID(register.json()["id"])
    login = client.post(f"{AUTH}/login", json={"email": email, "password": PASSWORD})
    assert login.status_code == 200, login.text
    return login.json()["access_token"], user_id


def headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# --- Account, profile and age ------------------------------------------------


def test_registration_creates_empty_profile_and_default_preferences(
    client: TestClient, db_session: Session
) -> None:
    token, user_id = register_and_login(client)

    profile = db_session.scalar(select(UserProfile).where(UserProfile.user_id == user_id))
    preferences = db_session.scalar(
        select(UserPreference).where(UserPreference.user_id == user_id)
    )

    assert profile is not None and profile.date_of_birth is None
    assert preferences is not None
    assert preferences.text_scale == 100
    assert preferences.theme == "teal_sage"
    assert preferences.brightness == 100
    assert preferences.high_contrast is False
    assert preferences.read_aloud is True

    response = client.get("/api/v1/profile", headers=headers(token))
    assert response.status_code == 200
    body = response.json()
    assert body["full_name"] == "Kamala Devi"
    assert body["email"] == "kamala@example.com"
    assert body["date_of_birth"] is None
    assert body["age"] is None
    assert body["gender"] is None
    assert body["phone"] is None
    assert "hashed_password" not in body


def test_profile_update_and_age_are_derived_from_date_of_birth(client: TestClient) -> None:
    token, _ = register_and_login(client)
    today = date.today()
    birth_date = today.replace(year=today.year - 70)

    response = client.patch(
        "/api/v1/profile",
        headers=headers(token),
        json={
            "full_name": "Kamala Devi Rao",
            "date_of_birth": birth_date.isoformat(),
            "gender": "female",
            "phone": "+91 98765 43210",
            "preferred_language": "kn",
        },
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["full_name"] == "Kamala Devi Rao"
    assert body["preferred_language"] == "kn"
    assert body["gender"] == "female"
    assert body["phone"] == "+91 98765 43210"
    assert body["age"] == 70

    # Age follows the single stored birth date, including the day before a
    # birthday, rather than being edited independently.
    almost_birthday = today.replace(year=today.year - 70) + timedelta(days=1)
    updated = client.patch(
        "/api/v1/profile",
        headers=headers(token),
        json={"date_of_birth": almost_birthday.isoformat()},
    )
    assert updated.status_code == 200
    assert updated.json()["age"] == 69


def test_profile_rejects_future_birth_dates_and_invalid_values(client: TestClient) -> None:
    token, _ = register_and_login(client)
    future = date.today() + timedelta(days=1)

    assert (
        client.patch(
            "/api/v1/profile",
            headers=headers(token),
            json={"date_of_birth": future.isoformat()},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/profile", headers=headers(token), json={"gender": "unknown"}
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/profile", headers=headers(token), json={"phone": "not-a-phone"}
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/profile", headers=headers(token), json={"full_name": None}
        ).status_code
        == 422
    )


def test_preferences_defaults_update_and_validation(client: TestClient) -> None:
    token, _ = register_and_login(client)

    response = client.get("/api/v1/profile/preferences", headers=headers(token))
    assert response.status_code == 200
    body = response.json()
    assert body["text_scale"] == 100
    assert body["theme"] == "teal_sage"
    assert body["brightness"] == 100
    assert body["speech_speed"] == 1.0

    updated = client.patch(
        "/api/v1/profile/preferences",
        headers=headers(token),
        json={
            "text_scale": 125,
            "theme": "ocean_blue",
            "brightness": 90,
            "high_contrast": True,
            "speech_speed": 1.5,
        },
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["text_scale"] == 125
    assert updated.json()["theme"] == "ocean_blue"
    assert updated.json()["brightness"] == 90
    assert updated.json()["high_contrast"] is True
    assert updated.json()["speech_speed"] == 1.5

    # Out-of-range, out-of-step and unknown values are all rejected.
    assert (
        client.patch(
            "/api/v1/profile/preferences",
            headers=headers(token),
            json={"speech_speed": 3},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/profile/preferences",
            headers=headers(token),
            json={"text_scale": 127},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/profile/preferences",
            headers=headers(token),
            json={"text_scale": 200},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/profile/preferences",
            headers=headers(token),
            json={"brightness": 93},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/profile/preferences",
            headers=headers(token),
            json={"theme": "neon_pink"},
        ).status_code
        == 422
    )

    # Both of the themes added for calmer and monochrome interfaces are accepted.
    for theme in ("black_white", "lavender_calm"):
        response = client.patch(
            "/api/v1/profile/preferences",
            headers=headers(token),
            json={"theme": theme},
        )
        assert response.status_code == 200, response.text
        assert response.json()["theme"] == theme


def test_private_endpoints_require_authentication(client: TestClient) -> None:
    for path in (
        "/api/v1/profile",
        "/api/v1/care/doctors",
        "/api/v1/family/contacts",
        "/api/v1/conversations",
        "/api/v1/learning/enrolments",
    ):
        response = client.get(path)
        assert response.status_code == 401, path
        assert response.json()["error"]["code"] == "missing_token"


def test_new_account_lists_are_empty(client: TestClient) -> None:
    token, _ = register_and_login(client)
    for path in (
        "/api/v1/care/doctors",
        "/api/v1/care/appointments",
        "/api/v1/care/medications",
        "/api/v1/care/reminders",
        "/api/v1/family/contacts",
        "/api/v1/family/emergency-contacts",
        "/api/v1/services/saved",
        "/api/v1/services/applications",
        "/api/v1/conversations",
    ):
        response = client.get(path, headers=headers(token))
        assert response.status_code == 200, path
        assert response.json() == []


def test_public_catalogues_start_empty(client: TestClient) -> None:
    for path in (
        "/api/v1/learning/categories",
        "/api/v1/learning/courses",
        "/api/v1/practice/simulations",
        "/api/v1/services/categories",
        "/api/v1/services/directory",
    ):
        response = client.get(path)
        assert response.status_code == 200, path
        assert response.json() == []


# --- Ownership isolation -----------------------------------------------------


def test_user_cannot_read_or_modify_another_users_record(
    client: TestClient,
) -> None:
    token_a, _ = register_and_login(client, name="User A", email="a@example.com")
    token_b, _ = register_and_login(client, name="User B", email="b@example.com")

    created = client.post(
        "/api/v1/care/doctors",
        headers=headers(token_a),
        json={"full_name": "Dr Test", "speciality": "General"},
    )
    assert created.status_code == 201, created.text
    doctor_id = created.json()["id"]

    assert client.get(f"/api/v1/care/doctors/{doctor_id}", headers=headers(token_b)).status_code == 404
    assert (
        client.patch(
            f"/api/v1/care/doctors/{doctor_id}",
            headers=headers(token_b),
            json={"full_name": "Hijacked"},
        ).status_code
        == 404
    )
    assert (
        client.delete(f"/api/v1/care/doctors/{doctor_id}", headers=headers(token_b)).status_code
        == 404
    )
    assert client.get("/api/v1/care/doctors", headers=headers(token_b)).json() == []

    # The owner still sees the untouched record.
    owner_view = client.get(f"/api/v1/care/doctors/{doctor_id}", headers=headers(token_a))
    assert owner_view.status_code == 200
    assert owner_view.json()["full_name"] == "Dr Test"


def test_appointment_cannot_reference_another_users_doctor(client: TestClient) -> None:
    token_a, _ = register_and_login(client, name="User A", email="a@example.com")
    token_b, _ = register_and_login(client, name="User B", email="b@example.com")

    doctor = client.post(
        "/api/v1/care/doctors",
        headers=headers(token_a),
        json={"full_name": "Dr A"},
    ).json()

    response = client.post(
        "/api/v1/care/appointments",
        headers=headers(token_b),
        json={
            "title": "Check-up",
            "scheduled_at": "2027-01-15T10:30:00+00:00",
            "doctor_id": doctor["id"],
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "invalid_reference"


# --- Care CRUD and constraints ----------------------------------------------


def test_care_crud_and_medication_date_validation(client: TestClient) -> None:
    token, _ = register_and_login(client)

    facility = client.post(
        "/api/v1/care/facilities",
        headers=headers(token),
        json={"name": "City Clinic", "facility_type": "clinic"},
    )
    assert facility.status_code == 201
    doctor = client.post(
        "/api/v1/care/doctors",
        headers=headers(token),
        json={"full_name": "Dr Rao", "phone": "+91 90000 00000"},
    )
    assert doctor.status_code == 201

    appointment = client.post(
        "/api/v1/care/appointments",
        headers=headers(token),
        json={
            "title": "BP check",
            "scheduled_at": "2027-02-01T09:00:00+00:00",
            "doctor_id": doctor.json()["id"],
            "facility_id": facility.json()["id"],
            "duration_minutes": 45,
        },
    )
    assert appointment.status_code == 201, appointment.text
    assert appointment.json()["status"] == "scheduled"

    medication = client.post(
        "/api/v1/care/medications",
        headers=headers(token),
        json={
            "name": "Example tablet",
            "dosage": "1 tablet",
            "start_date": "2027-01-01",
            "end_date": "2027-01-31",
        },
    )
    assert medication.status_code == 201
    bad_dates = client.post(
        "/api/v1/care/medications",
        headers=headers(token),
        json={
            "name": "Wrong dates",
            "start_date": "2027-02-01",
            "end_date": "2027-01-01",
        },
    )
    assert bad_dates.status_code == 422

    updated = client.patch(
        f"/api/v1/care/doctors/{doctor.json()['id']}",
        headers=headers(token),
        json={"speciality": "Cardiology"},
    )
    assert updated.status_code == 200
    assert updated.json()["speciality"] == "Cardiology"

    deleted = client.delete(
        f"/api/v1/care/medications/{medication.json()['id']}", headers=headers(token)
    )
    assert deleted.status_code == 204
    assert client.get("/api/v1/care/medications", headers=headers(token)).json() == []


def test_health_records_and_documents_reject_secrets(client: TestClient, db_session: Session) -> None:
    token, user_id = register_and_login(client)

    record = client.post(
        "/api/v1/care/health-records",
        headers=headers(token),
        json={"record_type": "allergy", "title": "Penicillin", "description": "Rash"},
    )
    assert record.status_code == 201

    secret = client.post(
        "/api/v1/care/health-records",
        headers=headers(token),
        json={"record_type": "note", "title": "My password", "description": "password: hunter2"},
    )
    assert secret.status_code == 422
    assert secret.json()["error"]["code"] == "secret_in_health_record"

    document = client.post(
        "/api/v1/care/documents",
        headers=headers(token),
        json={
            "title": "Blood report",
            "document_type": "report",
            "storage_reference": "vault://user/report.pdf",
        },
    )
    assert document.status_code == 201
    stored = db_session.scalar(select(MedicalDocument).where(MedicalDocument.user_id == user_id))
    assert stored is not None
    assert stored.storage_reference == "vault://user/report.pdf"
    # No binary content column exists; only a reference is stored.
    assert not hasattr(stored, "content")


def test_care_reminders_crud_validation_and_isolation(
    client: TestClient, db_session: Session
) -> None:
    from app.models import CareReminder

    token_a, user_a = register_and_login(client, name="User A", email="a@example.com")
    token_b, _ = register_and_login(client, name="User B", email="b@example.com")

    created = client.post(
        "/api/v1/care/reminders",
        headers=headers(token_a),
        json={
            "kind": "medicine",
            "label": "Evening tablet",
            "reminder_time": "20:00",
            "reminder_date": "2027-05-01",
            "frequency": "once",
        },
    )
    assert created.status_code == 201, created.text
    reminder = created.json()
    assert reminder["kind"] == "medicine"
    assert reminder["frequency"] == "once"
    assert reminder["reminder_date"] == "2027-05-01"

    # A one-time reminder without a date is rejected; a daily reminder is not.
    missing_date = client.post(
        "/api/v1/care/reminders",
        headers=headers(token_a),
        json={"kind": "checkup", "label": "Blood pressure", "reminder_time": "08:30"},
    )
    assert missing_date.status_code == 422
    assert missing_date.json()["error"]["code"] == "reminder_date_required"

    assert (
        client.post(
            "/api/v1/care/reminders",
            headers=headers(token_a),
            json={"kind": "checkup", "label": "BP", "reminder_time": "8:30"},
        ).status_code
        == 422
    )

    daily = client.post(
        "/api/v1/care/reminders",
        headers=headers(token_a),
        json={
            "kind": "medicine",
            "label": "Morning tablet",
            "reminder_time": "08:00",
            "frequency": "daily",
        },
    )
    assert daily.status_code == 201
    assert daily.json()["reminder_date"] is None

    updated = client.patch(
        f"/api/v1/care/reminders/{reminder['id']}",
        headers=headers(token_a),
        json={"label": "Evening tablet (updated)"},
    )
    assert updated.status_code == 200
    assert updated.json()["label"] == "Evening tablet (updated)"

    # Another account can neither read nor delete the reminder.
    assert (
        client.get(
            f"/api/v1/care/reminders/{reminder['id']}", headers=headers(token_b)
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/v1/care/reminders/{reminder['id']}", headers=headers(token_b)
        ).status_code
        == 404
    )

    owned = db_session.scalar(
        select(func.count()).select_from(CareReminder).where(CareReminder.user_id == user_a)
    )
    assert owned == 2

    assert (
        client.delete(
            f"/api/v1/care/reminders/{reminder['id']}", headers=headers(token_a)
        ).status_code
        == 204
    )


# --- Family, consent and duplicates -----------------------------------------


def test_family_contacts_and_duplicate_phone_prevention(client: TestClient) -> None:
    token, _ = register_and_login(client)

    first = client.post(
        "/api/v1/family/contacts",
        headers=headers(token),
        json={"full_name": "Meera", "relationship": "Daughter", "phone": "+91 90000 11111"},
    )
    assert first.status_code == 201
    assert first.json()["phone"] == "+919000011111"
    duplicate = client.post(
        "/api/v1/family/contacts",
        headers=headers(token),
        json={"full_name": "Someone else", "phone": "+919000011111"},
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "duplicate_record"

    emergency = client.post(
        "/api/v1/family/emergency-contacts",
        headers=headers(token),
        json={"full_name": "Meera", "phone": "+91 90000 11111", "priority": 1},
    )
    assert emergency.status_code == 201
    duplicate_emergency = client.post(
        "/api/v1/family/emergency-contacts",
        headers=headers(token),
        json={"full_name": "Meera again", "phone": "+91 90000 11111"},
    )
    assert duplicate_emergency.status_code == 409


def test_sharing_permission_is_denied_by_default_and_consent_is_audited(
    client: TestClient, db_session: Session
) -> None:
    token, _ = register_and_login(client)
    contact = client.post(
        "/api/v1/family/contacts",
        headers=headers(token),
        json={"full_name": "Ravi", "relationship": "Son"},
    ).json()

    permission = client.post(
        "/api/v1/family/permissions",
        headers=headers(token),
        json={"contact_id": contact["id"], "permission": "reminders"},
    )
    assert permission.status_code == 201
    assert permission.json()["is_granted"] is False
    assert permission.json()["granted_at"] is None

    grant = client.patch(
        f"/api/v1/family/permissions/{permission.json()['id']}",
        headers=headers(token),
        json={"is_granted": True},
    )
    assert grant.status_code == 200
    assert grant.json()["is_granted"] is True
    assert grant.json()["granted_at"] is not None

    revoke = client.patch(
        f"/api/v1/family/permissions/{permission.json()['id']}",
        headers=headers(token),
        json={"is_granted": False},
    )
    assert revoke.status_code == 200
    assert revoke.json()["revoked_at"] is not None

    consent = client.get("/api/v1/family/consent-records", headers=headers(token))
    assert consent.status_code == 200
    assert [item["is_granted"] for item in consent.json()] == [False, True, False]

    # Creating a consent event directly updates the matching permission.
    direct = client.post(
        "/api/v1/family/consent-records",
        headers=headers(token),
        json={"contact_id": contact["id"], "consent_type": "wellness", "is_granted": True},
    )
    assert direct.status_code == 201
    permissions = client.get("/api/v1/family/permissions", headers=headers(token)).json()
    wellness = next(item for item in permissions if item["permission"] == "wellness")
    assert wellness["is_granted"] is True

    # Consent rows are append-only.
    assert (
        client.patch(
            f"/api/v1/family/consent-records/{direct.json()['id']}",
            headers=headers(token),
            json={"is_granted": False},
        ).status_code
        == 405
    )


def test_invitation_response_never_exposes_the_token(client: TestClient) -> None:
    token, _ = register_and_login(client)
    response = client.post(
        "/api/v1/family/invitations",
        headers=headers(token),
        json={"invited_email": "meera@example.com", "expires_in_days": 7},
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["status"] == "pending"
    assert "token_hash" not in body
    assert "token" not in body


# --- Digital services -------------------------------------------------------


def create_service(db_session: Session) -> Service:
    category = ServiceCategory(slug="government", title="Government")
    db_session.add(category)
    db_session.commit()
    service = Service(
        category_id=category.id,
        slug="passport",
        name="Passport Seva",
        official_url="https://www.passportindia.gov.in/",
        is_verified=True,
        is_active=True,
    )
    db_session.add(service)
    db_session.commit()
    return service


def test_saved_services_and_application_status_are_honest(
    client: TestClient, db_session: Session
) -> None:
    token, _ = register_and_login(client)
    service = create_service(db_session)

    directory = client.get("/api/v1/services/directory")
    assert directory.status_code == 200
    directory_entry = next(row for row in directory.json() if row["id"] == str(service.id))
    assert directory_entry["is_verified"] is True
    assert directory_entry["verified_at"] is None
    assert directory_entry["official_url"] == service.official_url

    saved = client.post(
        "/api/v1/services/saved", headers=headers(token), json={"service_id": str(service.id)}
    )
    assert saved.status_code == 201
    duplicate = client.post(
        "/api/v1/services/saved", headers=headers(token), json={"service_id": str(service.id)}
    )
    assert duplicate.status_code == 409

    application = client.post(
        "/api/v1/services/applications",
        headers=headers(token),
        json={"service_id": str(service.id), "reference_number": "DRAFT-1"},
    )
    assert application.status_code == 201
    assert application.json()["status"] == "draft"
    assert application.json()["submitted_at"] is None

    submitted = client.patch(
        f"/api/v1/services/applications/{application.json()['id']}",
        headers=headers(token),
        json={"status": "submitted"},
    )
    assert submitted.status_code == 422

    cancelled = client.patch(
        f"/api/v1/services/applications/{application.json()['id']}",
        headers=headers(token),
        json={"status": "cancelled"},
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["submitted_at"] is None


# --- Learning and practice --------------------------------------------------


def create_course(db_session: Session) -> tuple[Course, Lesson]:
    category = LearningCategory(slug="smartphone", title="Smartphone basics")
    db_session.add(category)
    db_session.commit()
    course = Course(
        category_id=category.id,
        slug="first-steps",
        title="First steps",
        is_published=True,
    )
    db_session.add(course)
    db_session.commit()
    lesson = Lesson(
        course_id=course.id,
        slug="power-on",
        title="Power on",
        content="Press and hold the power button.",
        estimated_minutes=3,
        is_published=True,
    )
    db_session.add(lesson)
    db_session.commit()
    return course, lesson


def test_learning_progress_and_duplicate_enrolment(
    client: TestClient, db_session: Session
) -> None:
    token, _ = register_and_login(client)
    course, lesson = create_course(db_session)

    enrolment = client.post(
        "/api/v1/learning/enrolments",
        headers=headers(token),
        json={"course_id": str(course.id)},
    )
    assert enrolment.status_code == 201
    assert enrolment.json()["status"] == "active"
    duplicate = client.post(
        "/api/v1/learning/enrolments",
        headers=headers(token),
        json={"course_id": str(course.id)},
    )
    assert duplicate.status_code == 409

    progress = client.post(
        "/api/v1/learning/progress",
        headers=headers(token),
        json={"lesson_id": str(lesson.id), "is_completed": True},
    )
    assert progress.status_code == 201
    assert progress.json()["is_completed"] is True
    assert progress.json()["completed_at"] is not None

    incomplete = client.patch(
        f"/api/v1/learning/progress/{progress.json()['id']}",
        headers=headers(token),
        json={"is_completed": False},
    )
    assert incomplete.status_code == 200
    assert incomplete.json()["completed_at"] is None

    completed = client.patch(
        f"/api/v1/learning/enrolments/{enrolment.json()['id']}",
        headers=headers(token),
        json={"status": "completed"},
    )
    assert completed.status_code == 200
    assert completed.json()["completed_at"] is not None


def test_unpublished_content_cannot_be_enrolled(client: TestClient, db_session: Session) -> None:
    token, _ = register_and_login(client)
    category = LearningCategory(slug="hidden", title="Hidden")
    db_session.add(category)
    db_session.commit()
    course = Course(
        category_id=category.id, slug="draft", title="Draft", is_published=False
    )
    db_session.add(course)
    db_session.commit()

    response = client.post(
        "/api/v1/learning/enrolments",
        headers=headers(token),
        json={"course_id": str(course.id)},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "invalid_reference"


def test_practice_attempt_records_progress_only(client: TestClient, db_session: Session) -> None:
    token, _ = register_and_login(client)
    simulation = PracticeSimulation(
        slug="upi-practice",
        category="banking",
        title="Practice a UPI payment",
        is_published=True,
    )
    db_session.add(simulation)
    db_session.commit()

    attempt = client.post(
        "/api/v1/practice/attempts",
        headers=headers(token),
        json={"simulation_id": str(simulation.id), "mode": "guided"},
    )
    assert attempt.status_code == 201
    assert attempt.json()["status"] == "in_progress"
    assert attempt.json()["score"] is None

    completed = client.patch(
        f"/api/v1/practice/attempts/{attempt.json()['id']}",
        headers=headers(token),
        json={"status": "completed", "score": 90},
    )
    assert completed.status_code == 200
    assert completed.json()["completed_at"] is not None
    assert completed.json()["score"] == 90

    # Only progress is stored; no payment credential fields exist.
    assert "upi_pin" not in PracticeAttempt.__table__.columns


# --- AI conversations -------------------------------------------------------


def test_saved_conversations_are_private_and_reject_secrets(client: TestClient) -> None:
    token_a, _ = register_and_login(client, name="User A", email="a@example.com")
    token_b, _ = register_and_login(client, name="User B", email="b@example.com")

    conversation = client.post(
        "/api/v1/conversations",
        headers=headers(token_a),
        json={"title": "Banking help", "language": "hi"},
    )
    assert conversation.status_code == 201
    conversation_id = conversation.json()["id"]

    message = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        headers=headers(token_a),
        json={"role": "user", "content": "How do I check my balance?"},
    )
    assert message.status_code == 201

    secret = client.post(
        f"/api/v1/conversations/{conversation_id}/messages",
        headers=headers(token_a),
        json={"role": "user", "content": "My OTP is 123456"},
    )
    assert secret.status_code == 422

    assert (
        client.get(f"/api/v1/conversations/{conversation_id}", headers=headers(token_b)).status_code
        == 404
    )
    assert (
        client.post(
            f"/api/v1/conversations/{conversation_id}/messages",
            headers=headers(token_b),
            json={"role": "user", "content": "Hello"},
        ).status_code
        == 404
    )

    messages = client.get(
        f"/api/v1/conversations/{conversation_id}/messages", headers=headers(token_a)
    )
    assert messages.status_code == 200
    assert len(messages.json()) == 1


def test_deleting_a_conversation_removes_its_messages(
    client: TestClient, db_session: Session
) -> None:
    token, _ = register_and_login(client)
    conversation = client.post(
        "/api/v1/conversations", headers=headers(token), json={"language": "en"}
    ).json()
    client.post(
        f"/api/v1/conversations/{conversation['id']}/messages",
        headers=headers(token),
        json={"role": "assistant", "content": "Hello"},
    )

    assert (
        client.delete(f"/api/v1/conversations/{conversation['id']}", headers=headers(token)).status_code
        == 204
    )
    remaining = db_session.scalar(select(func.count()).select_from(ConversationMessage))
    assert remaining == 0


# --- Relationships and cascade ----------------------------------------------


def test_user_relationships_and_account_deletion_cascade(
    client: TestClient, db_session: Session
) -> None:
    token, user_id = register_and_login(client)
    doctor = client.post(
        "/api/v1/care/doctors", headers=headers(token), json={"full_name": "Dr A"}
    ).json()
    client.post(
        "/api/v1/care/appointments",
        headers=headers(token),
        json={"title": "Visit", "scheduled_at": "2027-03-01T10:00:00Z", "doctor_id": doctor["id"]},
    )
    client.post(
        "/api/v1/family/contacts",
        headers=headers(token),
        json={"full_name": "Meera", "phone": "+91 90000 22222"},
    )

    user = db_session.get(User, user_id)
    assert user is not None
    assert len(user.doctors) == 1
    assert len(user.appointments) == 1
    assert len(user.family_contacts) == 1
    assert user.profile is not None

    db_session.delete(user)
    db_session.commit()

    assert db_session.scalar(select(func.count()).select_from(Doctor)) == 0
    assert db_session.scalar(select(func.count()).select_from(Appointment)) == 0
    assert db_session.scalar(select(func.count()).select_from(FamilyContact)) == 0
    assert db_session.scalar(select(func.count()).select_from(UserProfile)) == 0
    assert db_session.scalar(select(func.count()).select_from(Conversation)) == 0


def test_foreign_key_is_enforced_by_the_database(client: TestClient, db_session: Session) -> None:
    token, _ = register_and_login(client)
    # A missing account cannot own a row; the API never does this, but the
    # database constraint is the final authority.
    from sqlalchemy.exc import IntegrityError

    from app.models import Doctor as DoctorModel

    db_session.add(DoctorModel(user_id=uuid4(), full_name="Orphan"))
    try:
        db_session.commit()
        raised = False
    except IntegrityError:
        db_session.rollback()
        raised = True
    assert raised


def test_every_private_table_enforces_user_ownership() -> None:
    from app.models import Base

    owned_models = (
        Appointment,
        CareReminder,
        Conversation,
        CourseEnrolment,
        Doctor,
        FamilyContact,
        LessonProgress,
        MedicalDocument,
        PracticeAttempt,
    )
    for model in owned_models:
        table = model.__table__
        assert "user_id" in table.columns, model.__name__
        assert table.c.user_id.foreign_keys, model.__name__
        assert table.c.user_id.nullable is False
    assert User.__table__.c.id is not None
    assert Base.metadata.tables
