"""Add optional user config names and per-admin permission."""

from alembic import op
import sqlalchemy as sa

revision = "412a6ce98db0"
down_revision = "91d3fc2a81a4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("admins", sa.Column("can_rename_configs", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("users", sa.Column("config_name", sa.String(120), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_column("config_name")
    with op.batch_alter_table("admins") as batch:
        batch.drop_column("can_rename_configs")
