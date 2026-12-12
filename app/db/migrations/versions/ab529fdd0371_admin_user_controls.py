"""Add per-admin user controls and recover known legacy creators."""

import sqlalchemy as sa
from alembic import op

revision = "ab529fdd0371"
down_revision = "2d47834f1d05"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("admins", sa.Column("deny_user_edit", sa.Boolean(), server_default=sa.false(), nullable=False))
    op.add_column("admins", sa.Column("deny_user_delete", sa.Boolean(), server_default=sa.false(), nullable=False))

    admins = sa.table(
        "admins", sa.column("id"), sa.column("username"),
        sa.column("parent_admin_id"), sa.column("created_by_username"),
    )
    parent = admins.alias("creator")
    connection = op.get_bind()
    known = connection.execute(
        sa.select(admins.c.id, parent.c.username)
        .join(parent, admins.c.parent_admin_id == parent.c.id)
        .where(admins.c.created_by_username.is_(None))
    ).all()
    for admin_id, username in known:
        connection.execute(admins.update().where(admins.c.id == admin_id).values(created_by_username=username))


def downgrade() -> None:
    op.drop_column("admins", "deny_user_delete")
    op.drop_column("admins", "deny_user_edit")
