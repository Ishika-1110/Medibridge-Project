"""make_audit_actor_nullable

Revision ID: 9c3f2e4c1b7a
Revises: 335b03f58e21
Create Date: 2026-03-31 08:35:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "9c3f2e4c1b7a"
down_revision = "335b03f58e21"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("audit_logs", schema=None) as batch_op:
        batch_op.alter_column("actor_id", existing_type=sa.Integer(), nullable=True)


def downgrade():
    with op.batch_alter_table("audit_logs", schema=None) as batch_op:
        batch_op.alter_column("actor_id", existing_type=sa.Integer(), nullable=False)
