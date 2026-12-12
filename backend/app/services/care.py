"""Elderly Care services with cross-record ownership validation."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from app.core.exceptions import AppError
from app.models.care import (
    Appointment,
    CareReminder,
    Doctor,
    HealthRecord,
    HealthcareFacility,
    MedicalDocument,
    Medication,
)
from app.services.owned import OwnedService, require_owned_related


class DoctorService(OwnedService[Doctor]):
    model = Doctor
    order_by = "full_name"
    descending = False


class FacilityService(OwnedService[HealthcareFacility]):
    model = HealthcareFacility
    order_by = "name"
    descending = False


class AppointmentService(OwnedService[Appointment]):
    model = Appointment
    order_by = "scheduled_at"
    descending = False

    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        require_owned_related(self.session, Doctor, user_id, values.get("doctor_id"), label="Doctor")
        require_owned_related(
            self.session,
            HealthcareFacility,
            user_id,
            values.get("facility_id"),
            label="Healthcare facility",
        )

    def validate_update(
        self, user_id: UUID, record: Appointment, values: dict[str, Any]
    ) -> None:
        if "doctor_id" in values:
            require_owned_related(
                self.session, Doctor, user_id, values["doctor_id"], label="Doctor"
            )
        if "facility_id" in values:
            require_owned_related(
                self.session,
                HealthcareFacility,
                user_id,
                values["facility_id"],
                label="Healthcare facility",
            )


class MedicationService(OwnedService[Medication]):
    model = Medication

    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        self._check_dates(values.get("start_date"), values.get("end_date"))

    def validate_update(
        self, user_id: UUID, record: Medication, values: dict[str, Any]
    ) -> None:
        self._check_dates(
            values.get("start_date", record.start_date),
            values.get("end_date", record.end_date),
        )

    @staticmethod
    def _check_dates(start, end) -> None:
        if start and end and end < start:
            raise AppError(
                "End date cannot be before the start date.",
                code="invalid_date_range",
                status_code=422,
            )


class HealthRecordService(OwnedService[HealthRecord]):
    model = HealthRecord
    order_by = "recorded_at"

    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        # Health records must never be used to store credentials.
        for key in ("title", "description"):
            value = values.get(key)
            if isinstance(value, str) and _looks_like_secret(value):
                raise AppError(
                    "Do not save passwords, PINs or one-time codes in a health record.",
                    code="secret_in_health_record",
                    status_code=422,
                )


class MedicalDocumentService(OwnedService[MedicalDocument]):
    model = MedicalDocument


class CareReminderService(OwnedService[CareReminder]):
    model = CareReminder
    order_by = "reminder_date"
    descending = False

    def validate_create(self, user_id: UUID, values: dict[str, Any]) -> None:
        # ``exclude_unset`` drops an omitted ``frequency``, so fall back to the
        # column default before checking the date rule.
        self._check_date(values.get("frequency", "once"), values.get("reminder_date"))

    def validate_update(
        self, user_id: UUID, record: CareReminder, values: dict[str, Any]
    ) -> None:
        self._check_date(
            values.get("frequency", record.frequency),
            values.get("reminder_date", record.reminder_date),
        )

    @staticmethod
    def _check_date(frequency: str | None, reminder_date) -> None:
        # A one-time reminder must carry the date it fires on; a daily reminder
        # repeats at the chosen time and needs no single date.
        if frequency == "once" and reminder_date is None:
            raise AppError(
                "A one-time reminder needs a date.",
                code="reminder_date_required",
                status_code=422,
            )


def _looks_like_secret(value: str) -> bool:
    lowered = value.lower()
    markers = ("otp", "upi pin", "password", "cvv")
    return any(marker in lowered for marker in markers)


__all__ = [
    "AppointmentService",
    "CareReminderService",
    "DoctorService",
    "FacilityService",
    "HealthRecordService",
    "MedicalDocumentService",
    "MedicationService",
]
