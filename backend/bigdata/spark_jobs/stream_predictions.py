"""
Job Spark Structured Streaming : Kafka (topic "predictions") -> MinIO.

- BRONZE : événements bruts parsés + métadonnées Kafka, Parquet, s3a://bronze/predictions/
- SILVER : données typées, nettoyées et dédupliquées, Parquet partitionné par date,
           s3a://silver/predictions/

Les deux requêtes tournent en parallèle dans la même SparkSession.
"""
import os

from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import (
    DoubleType, IntegerType, StringType, StructField, StructType,
)

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
KAFKA_TOPIC = os.getenv("KAFKA_TOPIC", "predictions")
MINIO_ENDPOINT = os.getenv("MINIO_ENDPOINT", "http://minio:9000")
TRIGGER = "30 seconds"

BRONZE_PATH = "s3a://bronze/predictions/"
BRONZE_CHECKPOINT = "s3a://bronze/_checkpoints/predictions"
SILVER_PATH = "s3a://silver/predictions/"
SILVER_CHECKPOINT = "s3a://silver/_checkpoints/predictions"

# Schéma exact des événements publiés par services/prediction_service.py
SCHEMA = StructType([
    StructField("machine_id", IntegerType()),
    StructField("user_id", IntegerType()),
    StructField("temperature", DoubleType()),
    StructField("vibration", DoubleType()),
    StructField("pression", DoubleType()),
    StructField("heures_fonctionnement", DoubleType()),
    StructField("regime_horaire", DoubleType()),
    StructField("etat", StringType()),
    StructField("probabilite", DoubleType()),
    StructField("timestamp", StringType()),
])

# Plages plausibles pour filtrer les valeurs aberrantes en silver
TEMP_MIN, TEMP_MAX = 0.0, 150.0      # °C
VIB_MIN, VIB_MAX = 0.0, 20.0         # mm/s
ETATS_VALIDES = ["Bon état", "Surveillance", "Critique"]


def build_spark(app_name: str = "ocp-stream-predictions") -> SparkSession:
    """SparkSession configurée pour MinIO (S3A). Réutilisée par batch_analytics.py."""
    return (
        SparkSession.builder.appName(app_name)
        .config("spark.hadoop.fs.s3a.endpoint", MINIO_ENDPOINT)
        .config("spark.hadoop.fs.s3a.access.key", os.environ["MINIO_ACCESS_KEY"])
        .config("spark.hadoop.fs.s3a.secret.key", os.environ["MINIO_SECRET_KEY"])
        .config("spark.hadoop.fs.s3a.path.style.access", "true")
        .config("spark.hadoop.fs.s3a.connection.ssl.enabled", "false")
        .config("spark.hadoop.fs.s3a.impl", "org.apache.hadoop.fs.s3a.S3AFileSystem")
        .config("spark.hadoop.fs.s3a.aws.credentials.provider",
                "org.apache.hadoop.fs.s3a.SimpleAWSCredentialsProvider")
        .config("spark.sql.session.timeZone", "UTC")
        .config("spark.sql.shuffle.partitions", "2")
        .getOrCreate()
    )


def main() -> None:
    spark = build_spark()
    spark.sparkContext.setLogLevel("WARN")

    raw = (
        spark.readStream.format("kafka")
        .option("kafka.bootstrap.servers", KAFKA_BOOTSTRAP)
        .option("subscribe", KAFKA_TOPIC)
        .option("startingOffsets", "earliest")
        .option("failOnDataLoss", "false")
        .load()
    )

    parsed = raw.select(
        F.from_json(F.col("value").cast("string"), SCHEMA).alias("data"),
        F.col("partition"),
        F.col("offset"),
        F.col("timestamp").alias("kafka_timestamp"),
    ).select("data.*", "partition", "offset", "kafka_timestamp")

    # ---------- BRONZE : brut parsé + métadonnées Kafka ----------
    bronze = parsed.withColumn("ingestion_time", F.current_timestamp())
    bronze_query = (
        bronze.writeStream.format("parquet")
        .option("path", BRONZE_PATH)
        .option("checkpointLocation", BRONZE_CHECKPOINT)
        .outputMode("append")
        .trigger(processingTime=TRIGGER)
        .queryName("bronze_predictions")
        .start()
    )

    # ---------- SILVER : typé, nettoyé, dédupliqué ----------
    silver = (
        parsed.withColumn("event_time", F.to_timestamp("timestamp"))
        .filter(F.col("machine_id").isNotNull())
        .filter(F.col("event_time").isNotNull())
        .filter(F.col("temperature").between(TEMP_MIN, TEMP_MAX))
        .filter(F.col("vibration").between(VIB_MIN, VIB_MAX))
        .filter(F.col("pression") >= 0)
        .filter(F.col("heures_fonctionnement") >= 0)
        .filter(F.col("regime_horaire") >= 0)
        .filter(F.col("probabilite").between(0.0, 1.0))
        .filter(F.col("etat").isin(ETATS_VALIDES))
        .withWatermark("event_time", "10 minutes")
        .dropDuplicates(["machine_id", "event_time"])
        .drop("timestamp")
        .withColumnRenamed("event_time", "timestamp")
        .withColumn("date", F.to_date("timestamp"))
        .select(
            "machine_id", "user_id", "temperature", "vibration", "pression",
            "heures_fonctionnement", "regime_horaire", "etat", "probabilite",
            "timestamp", "date", "partition", "offset", "kafka_timestamp",
        )
    )
    silver_query = (
        silver.writeStream.format("parquet")
        .option("path", SILVER_PATH)
        .option("checkpointLocation", SILVER_CHECKPOINT)
        .partitionBy("date")
        .outputMode("append")
        .trigger(processingTime=TRIGGER)
        .queryName("silver_predictions")
        .start()
    )

    print(f"[stream] bronze={bronze_query.id} silver={silver_query.id} démarrés", flush=True)
    spark.streams.awaitAnyTermination()


if __name__ == "__main__":
    main()
