"""
Job Spark BATCH : couche Gold calculée à partir de s3a://silver/predictions/.

Tables écrites (Parquet, mode overwrite) :
  - s3a://gold/machine_stats/        statistiques globales par machine
  - s3a://gold/daily_trends/         moyennes et comptages par (machine, jour)
  - s3a://gold/critical_episodes/    transitions vers "Critique" par machine
  - s3a://gold/risk_ranking/         classement des machines par score de risque
  - s3a://gold/summary/summary.json  synthèse JSON lisible par FastAPI (boto3)

Lancement : docker compose run --rm spark-batch
"""
import json
import sys
from datetime import date, datetime, timezone

from pyspark.sql import DataFrame, Window
from pyspark.sql import functions as F

from stream_predictions import SILVER_PATH, build_spark

GOLD = "s3a://gold"
SUMMARY_PATH = f"{GOLD}/summary/summary.json"

ETAT_BON, ETAT_SURV, ETAT_CRIT = "Bon état", "Surveillance", "Critique"


def log(msg: str) -> None:
    print(f"[batch] {msg}", flush=True)


def _hadoop_path(spark, path: str):
    jvm = spark.sparkContext._jvm
    p = jvm.org.apache.hadoop.fs.Path(path)
    return p, p.getFileSystem(spark.sparkContext._jsc.hadoopConfiguration())


def silver_existe(spark) -> bool:
    """True si le dossier silver existe et contient au moins un fichier Parquet."""
    p, fs = _hadoop_path(spark, SILVER_PATH)
    if not fs.exists(p):
        return False
    it = fs.listFiles(p, True)
    while it.hasNext():
        if it.next().getPath().getName().endswith(".parquet"):
            return True
    return False


def ecrire_texte(spark, path: str, contenu: str) -> None:
    """Écrit un fichier texte unique sur S3A (MinIO), sans dépendance à boto3."""
    p, fs = _hadoop_path(spark, path)
    out = fs.create(p, True)
    try:
        out.write(bytearray(contenu.encode("utf-8")))
    finally:
        out.close()


def ecrire(df: DataFrame, nom: str) -> None:
    # Tables petites : un seul fichier par table, plus simple à lire côté API.
    df.coalesce(1).write.mode("overwrite").parquet(f"{GOLD}/{nom}/")
    log(f"gold/{nom}/ écrit")


def compte_etat(etat: str):
    return F.sum(F.when(F.col("etat") == etat, 1).otherwise(0))


def machine_stats(silver: DataFrame) -> DataFrame:
    return (
        silver.groupBy("machine_id")
        .agg(
            F.count("*").alias("nb_predictions"),
            compte_etat(ETAT_BON).alias("nb_bon"),
            compte_etat(ETAT_SURV).alias("nb_surveillance"),
            compte_etat(ETAT_CRIT).alias("nb_critique"),
            F.round(F.avg("temperature"), 2).alias("avg_temperature"),
            F.max("temperature").alias("max_temperature"),
            F.round(F.avg("vibration"), 3).alias("avg_vibration"),
            F.max("vibration").alias("max_vibration"),
            F.round(F.avg("pression"), 3).alias("avg_pression"),
            F.round(F.avg("probabilite"), 3).alias("avg_probabilite"),
            # max_by : état de la ligne au timestamp le plus récent
            F.max_by("etat", "timestamp").alias("dernier_etat"),
            F.max("timestamp").alias("dernier_timestamp"),
            F.min("timestamp").alias("premier_timestamp"),
        )
        # pourcentages exprimés en % (0-100)
        .withColumn("pct_critique", F.round(100 * F.col("nb_critique") / F.col("nb_predictions"), 2))
        .withColumn("pct_surveillance", F.round(100 * F.col("nb_surveillance") / F.col("nb_predictions"), 2))
        .withColumn("dernier_etat_timestamp", F.col("dernier_timestamp"))
        .select(
            "machine_id", "nb_predictions", "nb_bon", "nb_surveillance", "nb_critique",
            "pct_critique", "pct_surveillance",
            "avg_temperature", "max_temperature", "avg_vibration", "max_vibration",
            "avg_pression", "avg_probabilite",
            "dernier_etat", "dernier_etat_timestamp", "premier_timestamp", "dernier_timestamp",
        )
        .orderBy("machine_id")
    )


def daily_trends(silver: DataFrame) -> DataFrame:
    return (
        silver.groupBy("machine_id", "date")
        .agg(
            F.count("*").alias("nb_predictions"),
            F.round(F.avg("temperature"), 2).alias("avg_temperature"),
            F.round(F.avg("vibration"), 3).alias("avg_vibration"),
            F.round(F.avg("pression"), 3).alias("avg_pression"),
            F.round(F.avg("heures_fonctionnement"), 1).alias("avg_heures_fonctionnement"),
            F.round(F.avg("regime_horaire"), 1).alias("avg_regime_horaire"),
            F.round(F.avg("probabilite"), 3).alias("avg_probabilite"),
            compte_etat(ETAT_BON).alias("nb_bon"),
            compte_etat(ETAT_SURV).alias("nb_surveillance"),
            compte_etat(ETAT_CRIT).alias("nb_critique"),
        )
        .orderBy("machine_id", "date")
    )


def critical_episodes(silver: DataFrame, machines: DataFrame) -> DataFrame:
    """Transition = état précédent != Critique ET état courant == Critique.

    La première mesure d'une machine n'a pas d'état précédent : on la considère comme
    "non Critique", donc une première mesure Critique compte comme une transition
    (même règle que le backend, qui notifie quand l'ancien état n'est pas Critique).
    L'offset Kafka départage deux mesures d'une même machine à la même seconde.
    """
    w = Window.partitionBy("machine_id").orderBy("timestamp", "offset")
    transitions = (
        silver.withColumn("etat_precedent", F.lag("etat").over(w))
        .filter(
            (F.col("etat") == ETAT_CRIT)
            & (F.coalesce(F.col("etat_precedent"), F.lit("")) != ETAT_CRIT)
        )
        .groupBy("machine_id")
        .agg(
            F.count("*").alias("nb_transitions_critique"),
            F.max("timestamp").alias("derniere_transition"),
        )
    )
    # Toutes les machines apparaissent, avec 0 transition si aucune.
    return (
        machines.join(transitions, "machine_id", "left")
        .fillna(0, subset=["nb_transitions_critique"])
        .orderBy("machine_id")
    )


def risk_ranking(silver: DataFrame, stats: DataFrame) -> DataFrame:
    """Score de risque dans [0, 1] :

        score = 0.5 * part_critique + 0.3 * part_surveillance + 0.2 * avg_proba_risque

    - part_critique, part_surveillance : fractions entre 0 et 1, soit pct_* / 100.
    - avg_proba_risque : normalisation de "probabilite". Dans silver, probabilite est la
      confiance du modèle dans l'état PRÉDIT : 0.9 sur une mesure "Bon état" signifie
      "très sûr que tout va bien". La moyenner telle quelle augmenterait le score des
      machines les plus saines. On la convertit donc en probabilité de ne pas être en
      bon état : 1 - probabilite si l'état est "Bon état", probabilite sinon.
    La moyenne brute reste disponible (avg_probabilite) pour comparaison.
    """
    proba_risque = (
        silver.withColumn(
            "proba_risque",
            F.when(F.col("etat") == ETAT_BON, 1 - F.col("probabilite")).otherwise(F.col("probabilite")),
        )
        .groupBy("machine_id")
        .agg(F.round(F.avg("proba_risque"), 3).alias("avg_proba_risque"))
    )
    scored = (
        stats.select("machine_id", "nb_predictions", "pct_critique", "pct_surveillance", "avg_probabilite")
        .join(proba_risque, "machine_id")
        .withColumn(
            "score_risque",
            F.round(
                0.5 * F.col("pct_critique") / 100
                + 0.3 * F.col("pct_surveillance") / 100
                + 0.2 * F.col("avg_proba_risque"),
                4,
            ),
        )
    )
    w = Window.orderBy(F.col("score_risque").desc(), F.col("machine_id"))
    return scored.withColumn("rang", F.row_number().over(w)).orderBy("rang")


def _json_default(v):
    if isinstance(v, (datetime, date)):
        return v.isoformat()
    raise TypeError(type(v))


def main() -> int:
    spark = build_spark("ocp-batch-analytics")
    spark.sparkContext.setLogLevel("WARN")

    if not silver_existe(spark):
        log(f"Aucune donnée dans {SILVER_PATH} : rien à calculer. "
            "Vérifie que le simulateur et le service spark-streaming tournent, puis relance.")
        spark.stop()
        return 0

    silver = spark.read.parquet(SILVER_PATH).cache()
    total = silver.count()
    if total == 0:
        log(f"{SILVER_PATH} existe mais ne contient aucune ligne : rien à calculer.")
        spark.stop()
        return 0
    log(f"{total} lignes lues depuis silver")

    stats = machine_stats(silver).cache()
    trends = daily_trends(silver)
    episodes = critical_episodes(silver, stats.select("machine_id")).cache()
    ranking = risk_ranking(silver, stats).cache()

    ecrire(stats, "machine_stats")
    ecrire(trends, "daily_trends")
    ecrire(episodes, "critical_episodes")
    ecrire(ranking, "risk_ranking")

    # ---------- summary.json ----------
    repartition = {r["etat"]: r["count"] for r in silver.groupBy("etat").count().collect()}
    top = ranking.first()
    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "total_predictions": total,
        "repartition_etats": {e: repartition.get(e, 0) for e in (ETAT_BON, ETAT_SURV, ETAT_CRIT)},
        "total_transitions_critique": int(episodes.agg(F.sum("nb_transitions_critique")).first()[0] or 0),
        "machine_plus_a_risque": {"machine_id": top["machine_id"], "score_risque": top["score_risque"]},
        "machine_stats": [r.asDict() for r in stats.collect()],
    }
    ecrire_texte(spark, SUMMARY_PATH,
                 json.dumps(summary, ensure_ascii=False, indent=2, default=_json_default))
    log(f"{SUMMARY_PATH} écrit")

    log("Couche Gold terminée.")
    spark.stop()
    return 0


if __name__ == "__main__":
    sys.exit(main())
