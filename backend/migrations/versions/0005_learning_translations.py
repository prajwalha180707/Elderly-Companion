"""Add localized learning catalogue content.

Revision ID: 0005_learning_translations
Revises: 0004_accessibility_preferences
Create Date: 2026-12-12

The migration is structural only and does not add catalogue or sample data.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005_learning_translations"
down_revision: str | None = "0004_accessibility_preferences"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _create_translation_table(
    table: str,
    parent_column: str,
    parent_table: str,
    content_columns: tuple[sa.Column, ...],
    unique_name: str,
) -> None:
    op.create_table(
        table,
        sa.Column(parent_column, sa.Uuid(), nullable=False),
        sa.Column("locale", sa.String(length=5), nullable=False),
        *content_columns,
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("locale IN ('en', 'hi', 'kn')", name=f"ck_{table}_locale_supported"),
        sa.ForeignKeyConstraint([parent_column], [f"{parent_table}.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(parent_column, "locale", name=unique_name),
    )


def upgrade() -> None:
    _create_translation_table(
        "learning_category_translations",
        "category_id",
        "learning_categories",
        (sa.Column("title", sa.String(length=160), nullable=False), sa.Column("description", sa.Text(), nullable=True)),
        "uq_learning_category_translation_locale",
    )
    _create_translation_table(
        "course_translations",
        "course_id",
        "courses",
        (sa.Column("title", sa.String(length=200), nullable=False), sa.Column("description", sa.Text(), nullable=True)),
        "uq_course_translation_locale",
    )
    _create_translation_table(
        "lesson_translations",
        "lesson_id",
        "lessons",
        (
            sa.Column("title", sa.String(length=200), nullable=False),
            sa.Column("summary", sa.Text(), nullable=True),
            sa.Column("content", sa.Text(), nullable=False),
        ),
        "uq_lesson_translation_locale",
    )


def downgrade() -> None:
    op.drop_table("lesson_translations")
    op.drop_table("course_translations")
    op.drop_table("learning_category_translations")
