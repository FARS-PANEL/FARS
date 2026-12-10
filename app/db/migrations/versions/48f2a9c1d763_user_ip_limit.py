"""Add optional simultaneous source IP caps."""

import sqlalchemy as sa
from alembic import op

revision = "48f2a9c1d763"
down_revision = "3e8cc45b716a"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("ip_limit", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "ip_limit")
