"""allow full UTC microsecond timestamps for generated emails"""
import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("emails") as batch_op:
        batch_op.alter_column(
            "created_at",
            existing_type=sa.String(25),
            type_=sa.String(40),
            existing_nullable=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("emails") as batch_op:
        batch_op.alter_column(
            "created_at",
            existing_type=sa.String(40),
            type_=sa.String(25),
            existing_nullable=False,
        )
