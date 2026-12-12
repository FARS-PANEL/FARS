"""Store host name overrides per admin."""

import sqlalchemy as sa
from alembic import op

revision = "16a3ab2c9b12"
down_revision = "412a6ce98db0"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "admin_host_names",
        sa.Column("admin_id", sa.BigInteger().with_variant(sa.Integer(), "sqlite"), sa.ForeignKey("admins.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("host_id", sa.BigInteger().with_variant(sa.Integer(), "sqlite"), sa.ForeignKey("hosts.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("name", sa.String(256), nullable=False),
    )
    op.create_index("ix_admin_host_names_host_id", "admin_host_names", ["host_id"])


def downgrade() -> None:
    op.drop_table("admin_host_names")
