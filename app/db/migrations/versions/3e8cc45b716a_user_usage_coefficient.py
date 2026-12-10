"""Add usage coefficient for individual users."""

import sqlalchemy as sa
from alembic import op

revision = "3e8cc45b716a"
down_revision = "8c7535d36e20"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("usage_coefficient", sa.Float(), server_default=sa.text("1.0"), nullable=False))


def downgrade() -> None:
    op.drop_column("users", "usage_coefficient")
