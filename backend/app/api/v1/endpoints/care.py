"""Elderly Care CRUD endpoints."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.core.exceptions import AppError
from app.db.session import get_db
from app.models.care import CareEvent, CareReminder, DailyRoutine, WellnessCheckIn
from app.services.owned import OwnedService
from app.models.user import User

from app.api.v1.endpoints.crud import build_owned_router
from app.schemas.care import (
    AppointmentCreate,
    AppointmentRead,
    AppointmentUpdate,
    CareReminderCreate,
    CareReminderRead,
    CareReminderUpdate,
    DoctorCreate,
    DoctorRead,
    DoctorUpdate,
    FacilityCreate,
    FacilityRead,
    FacilityUpdate,
    HealthRecordCreate,
    HealthRecordRead,
    HealthRecordUpdate,
    MedicalDocumentCreate,
    MedicalDocumentRead,
    MedicalDocumentUpdate,
    MedicationCreate,
    MedicationRead,
    MedicationUpdate,
    DailyRoutineCreate, DailyRoutineRead, DailyRoutineUpdate,
    WellnessCheckInCreate, WellnessCheckInRead, CareEventCreate, CareEventRead,
)
from app.services.care import (
    AppointmentService,
    CareReminderService,
    DoctorService,
    FacilityService,
    HealthRecordService,
    MedicalDocumentService,
    MedicationService,
)

router = APIRouter()

class DailyRoutineService(OwnedService[DailyRoutine]):
    model = DailyRoutine


class WellnessCheckInService(OwnedService[WellnessCheckIn]):
    model = WellnessCheckIn
    order_by = "recorded_at"


router.include_router(build_owned_router(prefix="/care/routines", tag="care", service_factory=DailyRoutineService, create_schema=DailyRoutineCreate, update_schema=DailyRoutineUpdate, read_schema=DailyRoutineRead, label="daily routines", create_label="a daily routine"))
router.include_router(build_owned_router(prefix="/care/wellness", tag="care", service_factory=WellnessCheckInService, create_schema=WellnessCheckInCreate, update_schema=None, read_schema=WellnessCheckInRead, label="wellness check-ins", create_label="a wellness check-in"))


@router.get("/care/events", response_model=list[CareEventRead], tags=["care"])
def list_care_events(limit: int = Query(default=100, ge=1, le=200), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(CareEvent).where(CareEvent.user_id == current_user.id).order_by(CareEvent.occurred_at.desc()).limit(limit)).all()


@router.post("/care/events", response_model=CareEventRead, status_code=status.HTTP_201_CREATED, tags=["care"])
def create_care_event(payload: CareEventCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    model = DailyRoutine if payload.event_type == "routine_done" else CareReminder
    exists = db.scalar(select(model.id).where(model.id == payload.resource_id, model.user_id == current_user.id))
    if exists is None:
        raise AppError("The care item was not found.", code="not_found", status_code=404)
    event = CareEvent(user_id=current_user.id, **payload.model_dump(exclude_none=True))
    db.add(event); db.commit(); db.refresh(event)
    return event

router.include_router(
    build_owned_router(
        prefix="/care/doctors",
        tag="care",
        service_factory=DoctorService,
        create_schema=DoctorCreate,
        update_schema=DoctorUpdate,
        read_schema=DoctorRead,
        label="doctors",
        create_label="a doctor",
    )
)
router.include_router(
    build_owned_router(
        prefix="/care/facilities",
        tag="care",
        service_factory=FacilityService,
        create_schema=FacilityCreate,
        update_schema=FacilityUpdate,
        read_schema=FacilityRead,
        label="healthcare facilities",
        create_label="a healthcare facility",
    )
)
router.include_router(
    build_owned_router(
        prefix="/care/appointments",
        tag="care",
        service_factory=AppointmentService,
        create_schema=AppointmentCreate,
        update_schema=AppointmentUpdate,
        read_schema=AppointmentRead,
        label="appointments",
        create_label="an appointment",
    )
)
router.include_router(
    build_owned_router(
        prefix="/care/medications",
        tag="care",
        service_factory=MedicationService,
        create_schema=MedicationCreate,
        update_schema=MedicationUpdate,
        read_schema=MedicationRead,
        label="medications",
        create_label="a medication",
    )
)
router.include_router(
    build_owned_router(
        prefix="/care/health-records",
        tag="care",
        service_factory=HealthRecordService,
        create_schema=HealthRecordCreate,
        update_schema=HealthRecordUpdate,
        read_schema=HealthRecordRead,
        label="health records",
        create_label="a health record",
    )
)
router.include_router(
    build_owned_router(
        prefix="/care/documents",
        tag="care",
        service_factory=MedicalDocumentService,
        create_schema=MedicalDocumentCreate,
        update_schema=MedicalDocumentUpdate,
        read_schema=MedicalDocumentRead,
        label="medical documents",
        create_label="a medical document",
    )
)
router.include_router(
    build_owned_router(
        prefix="/care/reminders",
        tag="care",
        service_factory=CareReminderService,
        create_schema=CareReminderCreate,
        update_schema=CareReminderUpdate,
        read_schema=CareReminderRead,
        label="care reminders",
        create_label="a care reminder",
    )
)

__all__ = ["router"]
