"""Add optional expiry dates for administrator access."""

import sqlalchemy as sa
from alembic import op

revision = "7610b39ca27d"
down_revision = "65ea8b629d14"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("admins", sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column("admins", "expires_at")
