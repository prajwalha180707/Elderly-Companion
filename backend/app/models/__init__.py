"""ORM models and the shared declarative base.

Importing this module registers every model on ``Base.metadata``, which is what
Alembic (and the test fixtures) rely on.
"""

from app.db.base import Base
from app.models.auth_session import AuthSession
from app.models.care import (
    Appointment,
    CareReminder,
    CareEvent,
    DailyRoutine,
    Doctor,
    HealthRecord,
    HealthcareFacility,
    MedicalDocument,
    Medication,
    WellnessCheckIn,
)
from app.models.conversations import AIUsageEvent, Conversation, ConversationMessage
from app.models.family import (
    AssistanceRequest,
    ConsentRecord,
    EmergencyContact,
    FamilyContact,
    FamilyInvitation,
    SharingPermission,
)
from app.models.learning import (
    CategoryTranslation,
    Course,
    CourseEnrolment,
    CourseTranslation,
    LearningCategory,
    Lesson,
    LessonProgress,
    LessonTranslation,
)
from app.models.practice import PracticeAttempt, PracticeSimulation
from app.models.preferences import UserPreference
from app.models.profile import UserProfile
from app.models.services import SavedService, Service, ServiceApplication, ServiceCategory, ServiceCategoryTranslation, ServiceTranslation
from app.models.user import User

__all__ = [
    "AssistanceRequest",
    "Appointment",
    "AuthSession",
    "AIUsageEvent",
    "Base",
    "CareReminder",
    "CareEvent",
    "DailyRoutine",
    "CategoryTranslation",
    "ConsentRecord",
    "Conversation",
    "ConversationMessage",
    "Course",
    "CourseEnrolment",
    "CourseTranslation",
    "Doctor",
    "EmergencyContact",
    "FamilyContact",
    "FamilyInvitation",
    "HealthRecord",
    "HealthcareFacility",
    "LearningCategory",
    "Lesson",
    "LessonProgress",
    "LessonTranslation",
    "MedicalDocument",
    "Medication",
    "PracticeAttempt",
    "PracticeSimulation",
    "SavedService",
    "Service",
    "ServiceApplication",
    "ServiceCategory",
    "ServiceCategoryTranslation",
    "ServiceTranslation",
    "SharingPermission",
    "User",
    "UserPreference",
    "UserProfile",
    "WellnessCheckIn",
]
