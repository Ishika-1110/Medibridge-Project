"""phase9_returns_refunds

Revision ID: d4f1a2b3c4d5
Revises: 9c3f2e4c1b7a
Create Date: 2026-03-31 12:30:00.000000
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'd4f1a2b3c4d5'
down_revision = '9c3f2e4c1b7a'
branch_labels = None
depends_on = None


return_reason_enum = sa.Enum(
    'damaged',
    'wrong_medicine',
    'expired_on_delivery',
    'quantity_mismatch',
    'other',
    name='return_reason_enum',
)
return_status_enum = sa.Enum('pending', 'accepted', 'rejected', 'disputed', 'resolved', name='return_status_enum')
refund_method_enum = sa.Enum('razorpay', 'credit_note', name='refund_method_enum')
refund_status_enum = sa.Enum('pending', 'processed', 'failed', name='refund_status_enum')
order_payment_method_enum = sa.Enum('online', 'cod', name='order_payment_methods')


def upgrade():
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect != 'sqlite':
        return_reason_enum.create(bind, checkfirst=True)
        return_status_enum.create(bind, checkfirst=True)
        refund_method_enum.create(bind, checkfirst=True)
        refund_status_enum.create(bind, checkfirst=True)
        order_payment_method_enum.create(bind, checkfirst=True)

    with op.batch_alter_table('orders', schema=None) as batch_op:
        batch_op.add_column(sa.Column('payment_method', order_payment_method_enum if dialect != 'sqlite' else sa.String(length=20), nullable=False, server_default='online'))
        batch_op.add_column(sa.Column('total_amount', sa.Numeric(10, 2), nullable=False, server_default='0.00'))
        batch_op.add_column(sa.Column('razorpay_payment_id', sa.String(length=100), nullable=True))

    if dialect == 'mysql':
        op.execute("ALTER TABLE orders MODIFY payment_status ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'paid'")

    op.create_table(
        'return_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('order_id', sa.Integer(), nullable=False),
        sa.Column('buyer_id', sa.Integer(), nullable=False),
        sa.Column('seller_id', sa.Integer(), nullable=False),
        sa.Column('reason', return_reason_enum if dialect != 'sqlite' else sa.String(length=50), nullable=False),
        sa.Column('reason_detail', sa.Text(), nullable=True),
        sa.Column('status', return_status_enum if dialect != 'sqlite' else sa.String(length=20), nullable=False, server_default='pending'),
        sa.Column('raised_at', sa.DateTime(), nullable=False),
        sa.Column('seller_response', sa.Text(), nullable=True),
        sa.Column('seller_responded_at', sa.DateTime(), nullable=True),
        sa.Column('admin_note', sa.Text(), nullable=True),
        sa.Column('admin_resolved_at', sa.DateTime(), nullable=True),
        sa.Column('refund_applicable', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['buyer_id'], ['users.id']),
        sa.ForeignKeyConstraint(['order_id'], ['orders.id']),
        sa.ForeignKeyConstraint(['seller_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('order_id')
    )
    op.create_index(op.f('ix_return_requests_order_id'), 'return_requests', ['order_id'], unique=True)
    op.create_index(op.f('ix_return_requests_buyer_id'), 'return_requests', ['buyer_id'], unique=False)
    op.create_index(op.f('ix_return_requests_seller_id'), 'return_requests', ['seller_id'], unique=False)

    op.create_table(
        'refunds',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('return_request_id', sa.Integer(), nullable=False),
        sa.Column('order_id', sa.Integer(), nullable=False),
        sa.Column('buyer_id', sa.Integer(), nullable=False),
        sa.Column('refund_method', refund_method_enum if dialect != 'sqlite' else sa.String(length=20), nullable=False),
        sa.Column('refund_amount', sa.Numeric(10, 2), nullable=False),
        sa.Column('razorpay_refund_id', sa.String(length=100), nullable=True),
        sa.Column('credit_note_number', sa.String(length=50), nullable=True),
        sa.Column('status', refund_status_enum if dialect != 'sqlite' else sa.String(length=20), nullable=False, server_default='pending'),
        sa.Column('processed_at', sa.DateTime(), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['buyer_id'], ['users.id']),
        sa.ForeignKeyConstraint(['order_id'], ['orders.id']),
        sa.ForeignKeyConstraint(['return_request_id'], ['return_requests.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('return_request_id')
    )
    op.create_index(op.f('ix_refunds_return_request_id'), 'refunds', ['return_request_id'], unique=True)
    op.create_index(op.f('ix_refunds_order_id'), 'refunds', ['order_id'], unique=False)
    op.create_index(op.f('ix_refunds_buyer_id'), 'refunds', ['buyer_id'], unique=False)


def downgrade():
    op.drop_index(op.f('ix_refunds_buyer_id'), table_name='refunds')
    op.drop_index(op.f('ix_refunds_order_id'), table_name='refunds')
    op.drop_index(op.f('ix_refunds_return_request_id'), table_name='refunds')
    op.drop_table('refunds')

    op.drop_index(op.f('ix_return_requests_seller_id'), table_name='return_requests')
    op.drop_index(op.f('ix_return_requests_buyer_id'), table_name='return_requests')
    op.drop_index(op.f('ix_return_requests_order_id'), table_name='return_requests')
    op.drop_table('return_requests')

    bind = op.get_bind()
    dialect = bind.dialect.name

    with op.batch_alter_table('orders', schema=None) as batch_op:
        batch_op.drop_column('razorpay_payment_id')
        batch_op.drop_column('total_amount')
        batch_op.drop_column('payment_method')

    if dialect == 'mysql':
        op.execute("ALTER TABLE orders MODIFY payment_status ENUM('pending','paid','failed') NOT NULL DEFAULT 'paid'")

    if dialect != 'sqlite':
        order_payment_method_enum.drop(bind, checkfirst=True)
        refund_status_enum.drop(bind, checkfirst=True)
        refund_method_enum.drop(bind, checkfirst=True)
        return_status_enum.drop(bind, checkfirst=True)
        return_reason_enum.drop(bind, checkfirst=True)
