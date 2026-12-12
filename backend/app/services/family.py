"""Family Companion services: contacts, invitations, consent and permissions."""

from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import select

from app.core.exceptions import AppError
from app.models.family import (
    ConsentRecord,
    EmergencyContact,
    FamilyContact,
    FamilyInvitation,
    SharingPermission,
)
from app.repositories.auth_session import hash_token
from app.services.owned import OwnedService, require_owned_related

INVITATION_TOKEN_BYTES = 32


class FamilyContactService(OwnedService[FamilyContact]):
    model = FamilyContact
    order_by = "full_name"
    descending = False


class EmergencyContactService(OwnedService[EmergencyContact]):
    model = EmergencyContact
    order_by = "priority"
    descending = False


class InvitationService(OwnedService[FamilyInvitation]):
    """Creates pending invitations. Email delivery is not implemented yet."""

    model = FamilyInvitation
    order_by = "created_at"

    def create(self, user_id: UUID, payload: BaseModel) -> FamilyInvitation:
        record, _ = self.create_with_token(user_id, payload)
        return record

    def create_with_token(self, user_id: UUID, payload: BaseModel) -> tuple[FamilyInvitation, str]:
        values = payload.model_dump(exclude_unset=True)
        days = int(values.pop("expires_in_days", 7))
        require_owned_related(
            self.session,
            FamilyContact,
            user_id,
            values.get("contact_id"),
            label="Family contact",
        )
        token = secrets.token_urlsafe(INVITATION_TOKEN_BYTES)
        values.update(
            token_hash=hash_token(token),
            status="pending",
            expires_at=datetime.now(tz=timezone.utc) + timedelta(days=days),
        )
        return self.repository.create(user_id, values), token

    def respond(self, current_user, token: str, *, accepted: bool) -> FamilyInvitation:
        invitation = self.session.scalar(select(FamilyInvitation).where(FamilyInvitation.token_hash == hash_token(token)).with_for_update())
        if invitation is None or invitation.status != "pending":
            raise AppError("This invitation is no longer available.", code="invitation_unavailable", status_code=404)
        now = datetime.now(tz=timezone.utc)
        expiry = invitation.expires_at if invitation.expires_at.tzinfo else invitation.expires_at.replace(tzinfo=timezone.utc)
        if expiry <= now:
            invitation.status = "expired"; invitation.responded_at = now; self.session.commit()
            raise AppError("This invitation has expired.", code="invitation_expired", status_code=410)
        if current_user.email.lower() != invitation.invited_email.lower():
            raise AppError("Sign in with the email address this invitation was sent to.", code="invitation_email_mismatch", status_code=403)
        if invitation.user_id == current_user.id:
            raise AppError("You cannot accept your own invitation.", code="invitation_self_accept", status_code=422)
        invitation.status = "accepted" if accepted else "declined"
        invitation.accepted_by_user_id = current_user.id if accepted else None
        invitation.responded_at = now
        self.session.commit(); self.session.refresh(invitation)
        return invitation

    def cancel(self, user_id: UUID, invitation_id: UUID) -> FamilyInvitation:
        invitation = self.get(user_id, invitation_id)
        if invitation.status != "pending":
            raise AppError("Only pending invitations can be cancelled.", code="invitation_unavailable", status_code=409)
        invitation.status = "revoked"; invitation.responded_at = datetime.now(tz=timezone.utc)
        self.session.commit(); self.session.refresh(invitation)
        return invitation


class SharingPermissionService(OwnedService[SharingPermission]):
    """Explicit, revocable sharing decisions. Every change adds a consent event."""

    model = SharingPermission

    def create(self, user_id: UUID, payload: BaseModel) -> SharingPermission:
        values = payload.model_dump(exclude_unset=True)
        require_owned_related(
            self.session,
            FamilyContact,
            user_id,
            values.get("contact_id"),
            label="Family contact",
        )
        existing = self.session.scalar(
            select(SharingPermission).where(
                SharingPermission.user_id == user_id,
                SharingPermission.contact_id == values["contact_id"],
                SharingPermission.permission == values["permission"],
            )
        )
        if existing is not None:
            raise AppError(
                "A permission for this contact and data type already exists.",
                code="duplicate_record",
                status_code=409,
            )
        self._apply_consent_state(values, bool(values.get("is_granted", False)))
        record = self.repository.create(user_id, values)
        self._append_consent_record(user_id, record, is_granted=record.is_granted)
        return record

    def update(
        self, user_id: UUID, resource_id: UUID, payload: BaseModel
    ) -> SharingPermission:
        record = self.get(user_id, resource_id)
        values = payload.model_dump(exclude_unset=True)
        if "is_granted" not in values:
            raise AppError(
                "Provide the sharing decision to update.",
                code="empty_update",
                status_code=422,
            )
        self._apply_consent_state(values, bool(values["is_granted"]))
        record = self.repository.update(record, values)
        self._append_consent_record(user_id, record, is_granted=record.is_granted)
        return record

    @staticmethod
    def _apply_consent_state(values: dict[str, Any], granted: bool) -> None:
        now = datetime.now(tz=timezone.utc)
        if granted:
            values["granted_at"] = now
            values["revoked_at"] = None
        else:
            values["revoked_at"] = now
            values["granted_at"] = None

    def _append_consent_record(
        self, user_id: UUID, permission: SharingPermission, *, is_granted: bool
    ) -> None:
        self.session.add(
            ConsentRecord(
                user_id=user_id,
                contact_id=permission.contact_id,
                consent_type=permission.permission,
                is_granted=is_granted,
                note="Sharing permission changed.",
            )
        )
        self.session.commit()


class ConsentRecordService(OwnedService[ConsentRecord]):
    """Append-only consent events. Records cannot be edited or deleted."""

    model = ConsentRecord
    order_by = "recorded_at"

    def create(self, user_id: UUID, payload: BaseModel) -> ConsentRecord:
        values = payload.model_dump(exclude_unset=True)
        require_owned_related(
            self.session,
            FamilyContact,
            user_id,
            values.get("contact_id"),
            label="Family contact",
        )
        record = ConsentRecord(user_id=user_id, **values)
        self.session.add(record)
        if values.get("contact_id") is not None:
            self._sync_permission(
                user_id,
                values["contact_id"],
                values["consent_type"],
                bool(values["is_granted"]),
            )
        self.session.commit()
        self.session.refresh(record)
        return record

    def update(self, user_id: UUID, resource_id: UUID, payload: BaseModel):
        raise AppError(
            "Consent records are append-only. Record a new decision instead.",
            code="consent_record_immutable",
            status_code=405,
        )

    def delete(self, user_id: UUID, resource_id: UUID) -> None:
        raise AppError(
            "Consent records are append-only and cannot be deleted.",
            code="consent_record_immutable",
            status_code=405,
        )

    def _sync_permission(
        self, user_id: UUID, contact_id: UUID, permission: str, granted: bool
    ) -> None:
        existing = self.session.scalar(
            select(SharingPermission).where(
                SharingPermission.user_id == user_id,
                SharingPermission.contact_id == contact_id,
                SharingPermission.permission == permission,
            )
        )
        now = datetime.now(tz=timezone.utc)
        if existing is None:
            existing = SharingPermission(
                user_id=user_id,
                contact_id=contact_id,
                permission=permission,
                is_granted=granted,
                granted_at=now if granted else None,
                revoked_at=None if granted else now,
            )
            self.session.add(existing)
            return
        existing.is_granted = granted
        existing.granted_at = now if granted else None
        existing.revoked_at = None if granted else now


__all__ = [
    "ConsentRecordService",
    "EmergencyContactService",
    "FamilyContactService",
    "InvitationService",
    "SharingPermissionService",
]
