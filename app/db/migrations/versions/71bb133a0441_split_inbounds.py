"""Persist the inbound chosen for each group membership."""
from alembic import op
import sqlalchemy as sa

revision = "71bb133a0441"
down_revision = "16a3ab2c9b12"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("groups", sa.Column("split_inbounds", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("users_groups_association", sa.Column("assigned_inbound", sa.BigInteger(), nullable=True))
    op.create_index("ix_group_assignment", "users_groups_association", ["groups_id", "assigned_inbound"])


def downgrade():
    op.drop_index("ix_group_assignment", table_name="users_groups_association")
    op.drop_column("users_groups_association", "assigned_inbound")
    op.drop_column("groups", "split_inbounds")
