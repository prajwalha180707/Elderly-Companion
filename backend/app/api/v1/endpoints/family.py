"""Family Companion endpoints: contacts, invitations, consent and emergencies."""

from datetime import datetime, timezone
from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.v1.endpoints.crud import AUTH_RESPONSES, build_owned_router
from app.db.session import get_db
from app.models.user import User
from app.schemas.family import (
    AssistanceRequestCreate,
    AssistanceRequestRead,
    AssistanceRequestStatusUpdate,
    ConsentRecordCreate,
    ConsentRecordRead,
    EmergencyContactCreate,
    EmergencyContactRead,
    EmergencyContactUpdate,
    FamilyContactCreate,
    FamilyContactRead,
    FamilyContactUpdate,
    FamilyInvitationCreate,
    FamilyInvitationRead,
    FamilyInvitationCreated,
    FamilyInvitationResponse,
    SharingPermissionCreate,
    SharingPermissionRead,
    SharingPermissionUpdate,
)
from app.services.family import (
    ConsentRecordService,
    EmergencyContactService,
    FamilyContactService,
    InvitationService,
    SharingPermissionService,
)
from app.models.family import AssistanceRequest, FamilyInvitation, SharingPermission
from app.models.care import Appointment, CareReminder, Medication, WellnessCheckIn
from app.models.profile import UserProfile
from app.models.user import User as AccountUser
from app.repositories.auth_session import hash_token

router = APIRouter()


@router.get("/family/assistance-requests", response_model=list[AssistanceRequestRead], tags=["family"])
def list_assistance_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(AssistanceRequest).where(AssistanceRequest.user_id == current_user.id).order_by(AssistanceRequest.created_at.desc()).limit(100)).all()


@router.post("/family/assistance-requests", response_model=AssistanceRequestRead, status_code=201, tags=["family"])
def create_assistance_request(payload: AssistanceRequestCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    request = AssistanceRequest(user_id=current_user.id, **payload.model_dump())
    db.add(request); db.commit(); db.refresh(request)
    return request


@router.post("/family/assistance-requests/{request_id}/cancel", response_model=AssistanceRequestRead, tags=["family"])
def cancel_assistance_request(request_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.core.exceptions import AppError
    request = db.scalar(select(AssistanceRequest).where(AssistanceRequest.id == request_id, AssistanceRequest.user_id == current_user.id))
    if request is None:
        raise AppError("The assistance request was not found.", code="not_found", status_code=404)
    if request.status not in ("open", "accepted"):
        raise AppError("This assistance request cannot be cancelled.", code="request_unavailable", status_code=409)
    request.status = "cancelled"; db.commit(); db.refresh(request)
    return request

router.include_router(
    build_owned_router(
        prefix="/family/contacts",
        tag="family",
        service_factory=FamilyContactService,
        create_schema=FamilyContactCreate,
        update_schema=FamilyContactUpdate,
        read_schema=FamilyContactRead,
        label="family contacts",
        create_label="a family contact",
    )
)
@router.get("/family/invitations", response_model=list[FamilyInvitationRead], tags=["family"])
def list_invitations(limit: int = Query(default=100, ge=1, le=200), offset: int = Query(default=0, ge=0), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return InvitationService(db).list(current_user.id, limit=limit, offset=offset)


@router.post("/family/invitations", response_model=FamilyInvitationCreated, status_code=201, tags=["family"])
def create_invitation(payload: FamilyInvitationCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    invitation, token = InvitationService(db).create_with_token(current_user.id, payload)
    return {**FamilyInvitationRead.model_validate(invitation).model_dump(), "invitation_token": token}


@router.post("/family/invitations/accept", response_model=FamilyInvitationRead, tags=["family"])
def accept_invitation(payload: FamilyInvitationResponse, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return InvitationService(db).respond(current_user, payload.invitation_token, accepted=True)


@router.post("/family/invitations/reject", response_model=FamilyInvitationRead, tags=["family"])
def reject_invitation(payload: FamilyInvitationResponse, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return InvitationService(db).respond(current_user, payload.invitation_token, accepted=False)


@router.post("/family/invitations/{invitation_id}/cancel", response_model=FamilyInvitationRead, tags=["family"])
def cancel_invitation(invitation_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return InvitationService(db).cancel(current_user.id, invitation_id)


@router.get("/family/invitations/{invitation_id}", response_model=FamilyInvitationRead, tags=["family"])
def read_invitation(invitation_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return InvitationService(db).get(current_user.id, invitation_id)


@router.delete("/family/invitations/{invitation_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["family"])
def delete_invitation(invitation_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from fastapi import Response
    InvitationService(db).cancel(current_user.id, invitation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _require_shared(db: Session, family_user_id: UUID, owner_id: UUID, permission_name: str) -> None:
    allowed = db.scalar(select(SharingPermission.id).join(FamilyInvitation, FamilyInvitation.contact_id == SharingPermission.contact_id).where(
        FamilyInvitation.user_id == owner_id, FamilyInvitation.accepted_by_user_id == family_user_id,
        FamilyInvitation.status == "accepted", SharingPermission.user_id == owner_id,
        SharingPermission.permission == permission_name, SharingPermission.is_granted.is_(True),
    ))
    if allowed is None:
        from app.core.exceptions import AppError
        raise AppError("The account owner has not shared this information with you.", code="sharing_not_permitted", status_code=404)


@router.get("/family/shared-links", tags=["family"])
def shared_links(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(select(FamilyInvitation, AccountUser.full_name).join(AccountUser, AccountUser.id == FamilyInvitation.user_id).where(
        FamilyInvitation.accepted_by_user_id == current_user.id, FamilyInvitation.status == "accepted"
    )).all()
    result=[]
    for invitation, name in rows:
        permissions=db.scalars(select(SharingPermission.permission).where(SharingPermission.user_id==invitation.user_id, SharingPermission.contact_id==invitation.contact_id, SharingPermission.is_granted.is_(True))).all()
        result.append({"owner_id": invitation.user_id, "display_name": name if permissions else None, "permissions": permissions})
    return result


@router.get("/family/shared/{owner_id}/profile", tags=["family"])
def shared_profile(owner_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_shared(db,current_user.id,owner_id,"profile")
    owner=db.get(AccountUser,owner_id)
    return {"full_name": owner.full_name}


@router.get("/family/shared/{owner_id}/reminders", tags=["family"])
def shared_reminders(owner_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_shared(db,current_user.id,owner_id,"reminders")
    return db.scalars(select(CareReminder).where(CareReminder.user_id==owner_id).order_by(CareReminder.reminder_time)).all()


@router.get("/family/shared/{owner_id}/wellness", tags=["family"])
def shared_wellness(owner_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_shared(db,current_user.id,owner_id,"wellness")
    return db.scalars(select(WellnessCheckIn).where(WellnessCheckIn.user_id==owner_id).order_by(WellnessCheckIn.recorded_at.desc()).limit(100)).all()


@router.get("/family/shared/{owner_id}/care", tags=["family"])
def shared_care(owner_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_shared(db, current_user.id, owner_id, "care")
    medications = db.scalars(select(Medication).where(Medication.user_id == owner_id, Medication.is_active.is_(True)).order_by(Medication.name)).all()
    appointments = db.scalars(select(Appointment).where(Appointment.user_id == owner_id).order_by(Appointment.scheduled_at.desc()).limit(100)).all()
    return {"medications": medications, "appointments": appointments}


@router.get("/family/shared/{owner_id}/requests", response_model=list[AssistanceRequestRead], tags=["family"])
def shared_assistance_requests(owner_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_shared(db, current_user.id, owner_id, "requests")
    return db.scalars(select(AssistanceRequest).where(AssistanceRequest.user_id == owner_id).order_by(AssistanceRequest.created_at.desc()).limit(100)).all()


@router.patch("/family/shared/{owner_id}/requests/{request_id}", response_model=AssistanceRequestRead, tags=["family"])
def update_shared_assistance_request(owner_id: UUID, request_id: UUID, payload: AssistanceRequestStatusUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.core.exceptions import AppError
    _require_shared(db, current_user.id, owner_id, "requests")
    request = db.scalar(select(AssistanceRequest).where(AssistanceRequest.id == request_id, AssistanceRequest.user_id == owner_id))
    if request is None:
        raise AppError("The assistance request was not found.", code="not_found", status_code=404)
    if request.status not in ("open", "accepted") or (request.status == "accepted" and payload.status == "accepted"):
        raise AppError("This assistance request cannot be updated.", code="request_unavailable", status_code=409)
    request.status = payload.status
    request.responded_by_user_id = current_user.id
    request.responded_at = datetime.now(timezone.utc)
    db.commit(); db.refresh(request)
    return request
router.include_router(
    build_owned_router(
        prefix="/family/permissions",
        tag="family",
        service_factory=SharingPermissionService,
        create_schema=SharingPermissionCreate,
        update_schema=SharingPermissionUpdate,
        read_schema=SharingPermissionRead,
        label="sharing permissions",
        create_label="a sharing permission",
    )
)
router.include_router(
    build_owned_router(
        prefix="/family/emergency-contacts",
        tag="family",
        service_factory=EmergencyContactService,
        create_schema=EmergencyContactCreate,
        update_schema=EmergencyContactUpdate,
        read_schema=EmergencyContactRead,
        label="emergency contacts",
        create_label="an emergency contact",
    )
)


@router.get(
    "/family/consent-records",
    response_model=list[ConsentRecordRead],
    summary="List consent records",
    description="Append-only history of sharing consent decisions.",
    responses=AUTH_RESPONSES,
    tags=["family"],
)
def list_consent_records(
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ConsentRecordService(db).list(current_user.id, limit=limit, offset=offset)


@router.post(
    "/family/consent-records",
    response_model=ConsentRecordRead,
    status_code=status.HTTP_201_CREATED,
    summary="Record a consent decision",
    description=(
        "Adds an immutable consent event and updates the matching sharing "
        "permission. Records cannot be edited or deleted."
    ),
    responses={**AUTH_RESPONSES, 422: {"description": "Invalid consent decision"}},
    tags=["family"],
)
def create_consent_record(
    payload: ConsentRecordCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ConsentRecordService(db).create(current_user.id, payload)


@router.patch(
    "/family/consent-records/{record_id}",
    status_code=status.HTTP_405_METHOD_NOT_ALLOWED,
    include_in_schema=False,
)
def consent_records_are_immutable(record_id: str) -> None:
    from app.core.exceptions import AppError

    raise AppError(
        "Consent records are append-only. Record a new decision instead.",
        code="consent_record_immutable",
        status_code=405,
    )


@router.delete(
    "/family/consent-records/{record_id}",
    status_code=status.HTTP_405_METHOD_NOT_ALLOWED,
    include_in_schema=False,
)
def consent_records_cannot_be_deleted(record_id: str) -> None:
    from app.core.exceptions import AppError

    raise AppError(
        "Consent records are append-only and cannot be deleted.",
        code="consent_record_immutable",
        status_code=405,
    )


__all__ = ["router"]
