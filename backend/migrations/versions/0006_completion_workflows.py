"""Add administrator, family link, and care workflow persistence.

Revision ID: 0006_completion_workflows
Revises: 0005_learning_translations
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0006_completion_workflows"
down_revision: str | None = "0005_learning_translations"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("is_admin", sa.Boolean(), server_default=sa.text("false"), nullable=False))
    with op.batch_alter_table("family_invitations") as batch:
        batch.add_column(sa.Column("accepted_by_user_id", sa.Uuid(), nullable=True))
        batch.create_foreign_key("fk_family_invitations_accepted_by_user_id_users", "users", ["accepted_by_user_id"], ["id"], ondelete="SET NULL")
    op.create_index("ix_family_invitations_accepted_by_user_id", "family_invitations", ["accepted_by_user_id"])
    op.create_table(
        "daily_routines",
        sa.Column("title", sa.String(200), nullable=False), sa.Column("description", sa.Text(), nullable=True),
        sa.Column("scheduled_time", sa.String(5), nullable=False),
        sa.Column("frequency", sa.String(10), server_default=sa.text("'daily'"), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False), sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("frequency IN ('daily', 'weekly')", name="ck_daily_routines_frequency_valid"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"), sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_daily_routines_user_id", "daily_routines", ["user_id"])
    op.create_index("ix_daily_routines_user_id_is_active", "daily_routines", ["user_id", "is_active"])
    op.create_table(
        "care_events",
        sa.Column("id", sa.Uuid(), nullable=False), sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("event_type", sa.String(24), nullable=False), sa.Column("resource_id", sa.Uuid(), nullable=False),
        sa.Column("occurred_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("note", sa.String(500), nullable=True),
        sa.CheckConstraint("event_type IN ('reminder_done', 'reminder_skipped', 'routine_done')", name="ck_care_events_event_type_valid"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"), sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_care_events_user_id", "care_events", ["user_id"])
    op.create_index("ix_care_events_user_id_occurred_at", "care_events", ["user_id", "occurred_at"])
    op.create_table(
        "wellness_check_ins",
        sa.Column("mood", sa.String(8), nullable=False), sa.Column("note", sa.String(1000), nullable=True),
        sa.Column("recorded_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False), sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.CheckConstraint("mood IN ('good', 'okay', 'low')", name="ck_wellness_check_ins_mood_valid"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"), sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_wellness_check_ins_user_id", "wellness_check_ins", ["user_id"])
    op.create_index("ix_wellness_check_ins_user_id_recorded_at", "wellness_check_ins", ["user_id", "recorded_at"])


def downgrade() -> None:
    op.drop_table("wellness_check_ins")
    op.drop_table("care_events")
    op.drop_table("daily_routines")
    op.drop_index("ix_family_invitations_accepted_by_user_id", table_name="family_invitations")
    with op.batch_alter_table("family_invitations") as batch:
        batch.drop_constraint("fk_family_invitations_accepted_by_user_id_users", type_="foreignkey")
        batch.drop_column("accepted_by_user_id")
    op.drop_column("users", "is_admin")
