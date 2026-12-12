"""Adjust accessibility preferences to percentage scales and colour themes.

Revision ID: 0004_accessibility_preferences
Revises: 0003_care_reminders
Create Date: 2026-12-12

Replaces the coarse ``font_size`` choice with a percentage ``text_scale`` and
adds a ``theme`` and an interface ``brightness`` preference. The migration
changes structure only: it inserts no rows, and the new columns carry server
defaults so existing rows keep working defaults.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0004_accessibility_preferences"
down_revision: str | None = "0003_care_reminders"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("user_preferences") as batch:
        batch.add_column(
            sa.Column(
                "text_scale",
                sa.Integer(),
                server_default=sa.text("100"),
                nullable=False,
            )
        )
        batch.add_column(
            sa.Column(
                "theme",
                sa.String(length=20),
                server_default=sa.text("'teal_sage'"),
                nullable=False,
            )
        )
        batch.add_column(
            sa.Column(
                "brightness",
                sa.Integer(),
                server_default=sa.text("100"),
                nullable=False,
            )
        )
        batch.drop_constraint(
            op.f("ck_user_preferences_font_size_valid"), type_="check"
        )
        batch.drop_column("font_size")
        batch.create_check_constraint(
            op.f("ck_user_preferences_text_scale_range"),
            "text_scale >= 80 AND text_scale <= 150",
        )
        batch.create_check_constraint(
            op.f("ck_user_preferences_theme_valid"),
            "theme IN ('teal_sage', 'ocean_blue', 'warm_sand', 'forest_green')",
        )
        batch.create_check_constraint(
            op.f("ck_user_preferences_brightness_range"),
            "brightness >= 50 AND brightness <= 100",
        )


def downgrade() -> None:
    with op.batch_alter_table("user_preferences") as batch:
        batch.drop_constraint(
            op.f("ck_user_preferences_text_scale_range"), type_="check"
        )
        batch.drop_constraint(
            op.f("ck_user_preferences_theme_valid"), type_="check"
        )
        batch.drop_constraint(
            op.f("ck_user_preferences_brightness_range"), type_="check"
        )
        batch.add_column(
            sa.Column(
                "font_size",
                sa.String(length=10),
                server_default=sa.text("'standard'"),
                nullable=False,
            )
        )
        batch.drop_column("text_scale")
        batch.drop_column("theme")
        batch.drop_column("brightness")
        batch.create_check_constraint(
            op.f("ck_user_preferences_font_size_valid"),
            "font_size IN ('standard', 'large', 'xl')",
        )
