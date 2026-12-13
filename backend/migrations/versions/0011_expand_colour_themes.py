"""Allow the Black & White and Lavender Calm colour themes.

Revision ID: 0011_expand_colour_themes
Revises: 0010_published_learning_catalogue
Create Date: 2026-12-13

The accessibility settings now offer six themes instead of four. This is an
additive change: existing rows keep their current theme and only the accepted
value list grows. No content or user data is inserted or removed.
"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0011_expand_colour_themes"
down_revision: str | None = "0010_learning_catalogue"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

THEME_CONSTRAINT = "ck_user_preferences_theme_valid"

UPGRADE_VALUES = (
    "theme IN ('teal_sage', 'ocean_blue', 'warm_sand', 'forest_green', "
    "'black_white', 'lavender_calm')"
)
DOWNGRADE_VALUES = (
    "theme IN ('teal_sage', 'ocean_blue', 'warm_sand', 'forest_green')"
)


def _replace_theme_constraint(expression: str) -> None:
    with op.batch_alter_table("user_preferences") as batch:
        batch.drop_constraint(op.f(THEME_CONSTRAINT), type_="check")
        batch.create_check_constraint(op.f(THEME_CONSTRAINT), expression)


def upgrade() -> None:
    _replace_theme_constraint(UPGRADE_VALUES)


def downgrade() -> None:
    # Any row still using one of the new themes must be moved to the default
    # before the narrower constraint can be restored.
    op.execute(
        "UPDATE user_preferences SET theme = 'teal_sage' "
        "WHERE theme IN ('black_white', 'lavender_calm')"
    )
    _replace_theme_constraint(DOWNGRADE_VALUES)
