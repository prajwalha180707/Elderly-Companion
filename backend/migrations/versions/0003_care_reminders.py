"""Create the care reminders table.

Revision ID: 0003_care_reminders
Revises: 0002_unified_domain_schema
Create Date: 2026-12-12

User-scheduled medicine, appointment and check-up reminders. The migration is
additive and inserts no rows: every reminder is entered by an authenticated
account, and each row is removed automatically when that account is deleted.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0003_care_reminders"
down_revision: str | None = "0002_unified_domain_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "care_reminders",
        sa.Column("kind", sa.String(length=20), nullable=False),
        sa.Column("label", sa.String(length=200), nullable=False),
        sa.Column("reminder_time", sa.String(length=5), nullable=False),
        sa.Column("reminder_date", sa.Date(), nullable=True),
        sa.Column("frequency", sa.String(length=10), server_default=sa.text("'once'"), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "frequency IN ('once', 'daily')",
            name=op.f("ck_care_reminders_frequency_valid"),
        ),
        sa.CheckConstraint(
            "kind IN ('medicine', 'appointment', 'checkup')",
            name=op.f("ck_care_reminders_kind_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_care_reminders_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_care_reminders")),
    )
    op.create_index(
        "ix_care_reminders_user_id_reminder_date",
        "care_reminders",
        ["user_id", "reminder_date"],
        unique=False,
    )
    op.create_index(
        op.f("ix_care_reminders_user_id"),
        "care_reminders",
        ["user_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_care_reminders_user_id"), table_name="care_reminders")
    op.drop_index("ix_care_reminders_user_id_reminder_date", table_name="care_reminders")
    op.drop_table("care_reminders")
