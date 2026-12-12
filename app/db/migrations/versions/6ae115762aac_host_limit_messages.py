"""Add optional subscription notices for device and IP limits."""

import sqlalchemy as sa
from alembic import op

revision = "6ae115762aac"
down_revision = "ab529fdd0371"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("hosts", sa.Column("device_limit_remark", sa.String(256), nullable=True))
    op.add_column("hosts", sa.Column("ip_limit_remark", sa.String(256), nullable=True))


def downgrade() -> None:
    op.drop_column("hosts", "ip_limit_remark")
    op.drop_column("hosts", "device_limit_remark")
