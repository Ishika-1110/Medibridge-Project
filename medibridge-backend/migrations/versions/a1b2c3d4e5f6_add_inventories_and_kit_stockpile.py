"""add inventories and kit_inventories for delivery/marketplace helpers

Revision ID: a1b2c3d4e5f6
Revises: 62b9ebda9423
Create Date: 2026-03-31

"""
from alembic import op
import sqlalchemy as sa


revision = "a1b2c3d4e5f6"
down_revision = "62b9ebda9423"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "inventories",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("medicine_id", sa.Integer(), nullable=False),
        sa.Column("seller_id", sa.Integer(), nullable=False),
        sa.Column("available_quantity", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["medicine_id"], ["medicines.id"]),
        sa.ForeignKeyConstraint(["seller_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("medicine_id"),
    )
    op.create_index(op.f("ix_inventories_medicine_id"), "inventories", ["medicine_id"], unique=True)
    op.create_index(op.f("ix_inventories_seller_id"), "inventories", ["seller_id"], unique=False)

    op.create_table(
        "kit_inventories",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("kit_id", sa.Integer(), nullable=False),
        sa.Column("seller_id", sa.Integer(), nullable=False),
        sa.Column("available_kits", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["kit_id"], ["kits.id"]),
        sa.ForeignKeyConstraint(["seller_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("kit_id"),
    )
    op.create_index(op.f("ix_kit_inventories_kit_id"), "kit_inventories", ["kit_id"], unique=True)
    op.create_index(op.f("ix_kit_inventories_seller_id"), "kit_inventories", ["seller_id"], unique=False)


def downgrade():
    op.drop_index(op.f("ix_kit_inventories_seller_id"), table_name="kit_inventories")
    op.drop_index(op.f("ix_kit_inventories_kit_id"), table_name="kit_inventories")
    op.drop_table("kit_inventories")
    op.drop_index(op.f("ix_inventories_seller_id"), table_name="inventories")
    op.drop_index(op.f("ix_inventories_medicine_id"), table_name="inventories")
    op.drop_table("inventories")
