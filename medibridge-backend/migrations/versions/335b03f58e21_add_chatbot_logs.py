"""add chatbot logs

Revision ID: 335b03f58e21
Revises: a1b2c3d4e5f6
Create Date: 2026-03-31 07:31:14.298804

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '335b03f58e21'
down_revision = 'a1b2c3d4e5f6'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('chatbot_logs',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=True),
    sa.Column('session_id', sa.String(length=100), nullable=False),
    sa.Column('user_message', sa.Text(), nullable=False),
    sa.Column('bot_response', sa.Text(), nullable=False),
    sa.Column('is_emergency', sa.Boolean(), nullable=False),
    sa.Column('matched_intent', sa.String(length=100), nullable=True),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('chatbot_logs', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_chatbot_logs_created_at'), ['created_at'], unique=False)
        batch_op.create_index(batch_op.f('ix_chatbot_logs_matched_intent'), ['matched_intent'], unique=False)
        batch_op.create_index(batch_op.f('ix_chatbot_logs_session_id'), ['session_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_chatbot_logs_user_id'), ['user_id'], unique=False)


def downgrade():
    with op.batch_alter_table('chatbot_logs', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_chatbot_logs_user_id'))
        batch_op.drop_index(batch_op.f('ix_chatbot_logs_session_id'))
        batch_op.drop_index(batch_op.f('ix_chatbot_logs_matched_intent'))
        batch_op.drop_index(batch_op.f('ix_chatbot_logs_created_at'))

    op.drop_table('chatbot_logs')
