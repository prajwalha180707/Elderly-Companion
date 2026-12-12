"""Persist consent-filtered assistance requests.

Revision ID: 0008_assistance_requests
Revises: 0007_ai_usage_events
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0008_assistance_requests"
down_revision: str | None = "0007_ai_usage_events"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "assistance_requests",
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("details", sa.Text(), nullable=True),
        sa.Column("status", sa.String(16), server_default=sa.text("'open'"), nullable=False),
        sa.Column("responded_by_user_id", sa.Uuid(), nullable=True),
        sa.Column("responded_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("status IN ('open', 'accepted', 'resolved', 'cancelled')", name="ck_assistance_requests_status_valid"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["responded_by_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_assistance_requests_user_id", "assistance_requests", ["user_id"])
    op.create_index("ix_assistance_requests_user_id_created_at", "assistance_requests", ["user_id", "created_at"])


def downgrade() -> None:
    op.drop_table("assistance_requests")
