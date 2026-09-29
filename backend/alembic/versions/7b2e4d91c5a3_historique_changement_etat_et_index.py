"""historique: colonne changement_etat + index pour la pagination et le nettoyage

Revision ID: 7b2e4d91c5a3
Revises: 3f1a9c2b7d40
Create Date: 2026-09-28 04:30:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "7b2e4d91c5a3"
down_revision: Union[str, Sequence[str], None] = "3f1a9c2b7d40"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _inspecteur():
    return sa.inspect(op.get_bind())


def _colonnes(table: str) -> set:
    return {c["name"] for c in _inspecteur().get_columns(table)}


def _index(table: str) -> set:
    return {i["name"] for i in _inspecteur().get_indexes(table)}


def upgrade() -> None:
    # Idempotent : create_all() peut avoir déjà créé colonne et index sur une base neuve.
    if "changement_etat" not in _colonnes("predictions"):
        op.add_column(
            "predictions",
            sa.Column("changement_etat", sa.Boolean(), nullable=False, server_default=sa.text("1")),
        )
        # Rattrapage de l'historique : une prédiction est un changement d'état si l'état
        # diffère de la prédiction précédente de la même machine (la première compte).
        if op.get_bind().dialect.name in ("mysql", "mariadb"):
            op.execute(
                """
                UPDATE predictions p
                JOIN (
                    SELECT id, LAG(etat) OVER (PARTITION BY machine_id ORDER BY created_at, id) AS precedent
                    FROM predictions
                ) x ON x.id = p.id
                SET p.changement_etat = (x.precedent IS NULL OR x.precedent <> p.etat)
                """
            )

    index_predictions = _index("predictions")
    if "ix_predictions_changement_etat" not in index_predictions:
        op.create_index("ix_predictions_changement_etat", "predictions", ["changement_etat"])
    if "ix_predictions_created_at" not in index_predictions:
        op.create_index("ix_predictions_created_at", "predictions", ["created_at"])


def downgrade() -> None:
    index_predictions = _index("predictions")
    if "ix_predictions_created_at" in index_predictions:
        op.drop_index("ix_predictions_created_at", table_name="predictions")
    if "ix_predictions_changement_etat" in index_predictions:
        op.drop_index("ix_predictions_changement_etat", table_name="predictions")
    if "changement_etat" in _colonnes("predictions"):
        op.drop_column("predictions", "changement_etat")
