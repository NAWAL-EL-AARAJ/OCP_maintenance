"""taches: lien vers la prediction d'origine + indicateur de creation automatique

Revision ID: 3f1a9c2b7d40
Revises: 2d2c2e6d1708
Create Date: 2026-09-28 03:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "3f1a9c2b7d40"
down_revision: Union[str, Sequence[str], None] = "2d2c2e6d1708"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _colonnes() -> set:
    return {c["name"] for c in sa.inspect(op.get_bind()).get_columns("maintenance_tasks")}


def upgrade() -> None:
    # Idempotent : create_all() peut avoir déjà créé ces colonnes sur une base neuve.
    colonnes = _colonnes()
    if "prediction_id" not in colonnes:
        op.add_column("maintenance_tasks", sa.Column("prediction_id", sa.Integer(), nullable=True))
        op.create_index(op.f("ix_maintenance_tasks_prediction_id"), "maintenance_tasks", ["prediction_id"], unique=False)
        op.create_foreign_key(
            "maintenance_tasks_prediction_id_fkey", "maintenance_tasks", "predictions",
            ["prediction_id"], ["id"],
        )
    if "auto" not in colonnes:
        op.add_column(
            "maintenance_tasks",
            sa.Column("auto", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        )


def downgrade() -> None:
    colonnes = _colonnes()
    if "auto" in colonnes:
        op.drop_column("maintenance_tasks", "auto")
    if "prediction_id" in colonnes:
        op.drop_constraint("maintenance_tasks_prediction_id_fkey", "maintenance_tasks", type_="foreignkey")
        op.drop_index(op.f("ix_maintenance_tasks_prediction_id"), table_name="maintenance_tasks")
        op.drop_column("maintenance_tasks", "prediction_id")
