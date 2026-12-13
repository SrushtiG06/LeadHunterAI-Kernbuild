"""leads and settings"""
import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "leads",
        sa.Column("id", sa.String(32), primary_key=True),
        sa.Column("company_name", sa.String(200), nullable=False),
        sa.Column("website", sa.String(300), nullable=False),
        sa.Column("industry", sa.String(100), nullable=False),
        sa.Column("location", sa.String(100), nullable=False),
        sa.Column("size", sa.String(30), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("founder_name", sa.String(120), nullable=False),
        sa.Column("founder_role", sa.String(120), nullable=False),
        sa.Column("contact_email", sa.String(200), nullable=False),
        sa.Column("opportunities", sa.JSON(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("created_at", sa.String(10), nullable=False),
    )
    for col in ("company_name", "industry", "score", "status"):
        op.create_index(f"ix_leads_{col}", "leads", [col])
    op.create_table("settings", sa.Column("key", sa.String(64), primary_key=True), sa.Column("value", sa.JSON(), nullable=False))


def downgrade() -> None:
    op.drop_table("settings")
    op.drop_table("leads")
