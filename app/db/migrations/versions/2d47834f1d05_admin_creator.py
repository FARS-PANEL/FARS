"""Record the username that created an administrator."""

import sqlalchemy as sa
from alembic import op

revision = "2d47834f1d05"
down_revision = "48f2a9c1d763"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("admins", sa.Column("created_by_username", sa.String(34), nullable=True))


def downgrade() -> None:
    op.drop_column("admins", "created_by_username")
