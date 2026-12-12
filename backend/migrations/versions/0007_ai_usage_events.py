"""Add shared authenticated AI rate-limit accounting.

Revision ID: 0007_ai_usage_events
Revises: 0006_completion_workflows
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0007_ai_usage_events"
down_revision: str | None = "0006_completion_workflows"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "ai_usage_events",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("requested_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_ai_usage_events_user_id_requested_at", "ai_usage_events", ["user_id", "requested_at"])


def downgrade() -> None:
    op.drop_table("ai_usage_events")
