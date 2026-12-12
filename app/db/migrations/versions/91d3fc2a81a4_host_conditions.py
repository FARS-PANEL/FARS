"""Allow limit conditions in host status filters."""

import sqlalchemy as sa
from alembic import op

revision = "91d3fc2a81a4"
down_revision = "6ae115762aac"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("hosts") as batch:
        batch.alter_column("status", existing_type=sa.String(60), type_=sa.String(160))


def downgrade() -> None:
    hosts = sa.table("hosts", sa.column("id"), sa.column("status"))
    conn = op.get_bind()
    allowed = {"active", "disabled", "limited", "expired", "on_hold"}
    for row in conn.execute(sa.select(hosts.c.id, hosts.c.status)).all():
        if row.status:
            base = ",".join(value for value in row.status.split(",") if value in allowed)
            conn.execute(hosts.update().where(hosts.c.id == row.id).values(status=base))
    with op.batch_alter_table("hosts") as batch:
        batch.alter_column("status", existing_type=sa.String(160), type_=sa.String(60))
