"""Add direct admin delegation and its opt-in permission."""

import sqlalchemy as sa
from alembic import op

revision = "65ea8b629d14"
down_revision = "1a2b3c4d5e6f"
branch_labels = None
depends_on = None

FOREIGN_KEY = "fk_admins_parent_admin_id_admins"
INDEX = "ix_admins_parent_admin_id"


def upgrade() -> None:
    op.add_column("admins", sa.Column("can_manage_sub_admins", sa.Boolean(), nullable=False, server_default=sa.false()))
    if op.get_bind().dialect.name == "sqlite":
        op.execute(
            "ALTER TABLE admins ADD COLUMN parent_admin_id BIGINT "
            "CONSTRAINT fk_admins_parent_admin_id_admins REFERENCES admins(id) ON DELETE RESTRICT"
        )
    else:
        op.add_column("admins", sa.Column("parent_admin_id", sa.BigInteger(), nullable=True))
        op.create_foreign_key(FOREIGN_KEY, "admins", "admins", ["parent_admin_id"], ["id"], ondelete="RESTRICT")
    op.create_index(INDEX, "admins", ["parent_admin_id"])


def downgrade() -> None:
    op.drop_index(INDEX, table_name="admins")
    if op.get_bind().dialect.name != "sqlite":
        op.drop_constraint(FOREIGN_KEY, "admins", type_="foreignkey")
    op.drop_column("admins", "parent_admin_id")
    op.drop_column("admins", "can_manage_sub_admins")
