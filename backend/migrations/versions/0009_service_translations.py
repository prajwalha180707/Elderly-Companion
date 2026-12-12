"""Add locale-specific Digital Services directory text.

Revision ID: 0009_service_translations
Revises: 0008_assistance_requests
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0009_service_translations"
down_revision: str | None = "0008_assistance_requests"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _create_translation_table(table: str, parent_field: str, parent_table: str, fields: tuple[sa.Column, ...], unique_name: str) -> None:
    op.create_table(
        table,
        sa.Column(parent_field, sa.Uuid(), nullable=False),
        sa.Column("locale", sa.String(length=5), nullable=False),
        *fields,
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("locale IN ('en', 'hi', 'kn')", name=f"ck_{table}_locale_supported"),
        sa.ForeignKeyConstraint([parent_field], [f"{parent_table}.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(parent_field, "locale", name=unique_name),
    )


def upgrade() -> None:
    _create_translation_table(
        "service_category_translations", "category_id", "service_categories",
        (sa.Column("title", sa.String(160), nullable=False), sa.Column("description", sa.Text(), nullable=True)),
        "uq_service_category_translation_locale",
    )
    _create_translation_table(
        "service_translations", "service_id", "services",
        (sa.Column("name", sa.String(200), nullable=False), sa.Column("description", sa.Text(), nullable=True), sa.Column("provider", sa.String(200), nullable=True)),
        "uq_service_translation_locale",
    )


def downgrade() -> None:
    op.drop_table("service_translations")
    op.drop_table("service_category_translations")
