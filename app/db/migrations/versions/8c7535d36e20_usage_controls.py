"""Add optional user speed caps and admin usage coefficients."""

import sqlalchemy as sa
from alembic import op

revision = "8c7535d36e20"
down_revision = "7610b39ca27d"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("speed_limit_bytes_per_second", sa.BigInteger(), nullable=True))
    op.add_column("admins", sa.Column("usage_coefficient", sa.Float(), server_default=sa.text("1.0"), nullable=False))


def downgrade() -> None:
    op.drop_column("admins", "usage_coefficient")
    op.drop_column("users", "speed_limit_bytes_per_second")
