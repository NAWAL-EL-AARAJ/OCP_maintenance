# Image Spark pour le job de streaming Kafka -> MinIO (bronze/silver).
# Les jars sont intégrés au build : aucun téléchargement (--packages / ivy) au démarrage.
FROM apache/spark:3.5.1-python3

USER root

# Versions alignées sur l'image : Spark 3.5.1, Scala 2.12, Hadoop 3.3.4
# (vérifié via ls /opt/spark/jars : hadoop-client-api-3.3.4.jar, scala-library-2.12.18.jar).
ARG SPARK_VERSION=3.5.1
ARG SCALA_BINARY=2.12
ARG KAFKA_CLIENTS_VERSION=3.4.1
ARG COMMONS_POOL2_VERSION=2.11.1
ARG HADOOP_AWS_VERSION=3.3.4
ARG AWS_SDK_BUNDLE_VERSION=1.12.262

ARG MAVEN=https://repo1.maven.org/maven2
ADD ${MAVEN}/org/apache/spark/spark-sql-kafka-0-10_${SCALA_BINARY}/${SPARK_VERSION}/spark-sql-kafka-0-10_${SCALA_BINARY}-${SPARK_VERSION}.jar /opt/spark/jars/
ADD ${MAVEN}/org/apache/spark/spark-token-provider-kafka-0-10_${SCALA_BINARY}/${SPARK_VERSION}/spark-token-provider-kafka-0-10_${SCALA_BINARY}-${SPARK_VERSION}.jar /opt/spark/jars/
ADD ${MAVEN}/org/apache/kafka/kafka-clients/${KAFKA_CLIENTS_VERSION}/kafka-clients-${KAFKA_CLIENTS_VERSION}.jar /opt/spark/jars/
ADD ${MAVEN}/org/apache/commons/commons-pool2/${COMMONS_POOL2_VERSION}/commons-pool2-${COMMONS_POOL2_VERSION}.jar /opt/spark/jars/
ADD ${MAVEN}/org/apache/hadoop/hadoop-aws/${HADOOP_AWS_VERSION}/hadoop-aws-${HADOOP_AWS_VERSION}.jar /opt/spark/jars/
ADD ${MAVEN}/com/amazonaws/aws-java-sdk-bundle/${AWS_SDK_BUNDLE_VERSION}/aws-java-sdk-bundle-${AWS_SDK_BUNDLE_VERSION}.jar /opt/spark/jars/

# ADD crée les fichiers en 600 root : on les rend lisibles par tous.
RUN chmod 644 /opt/spark/jars/*.jar

# Répertoires de travail (ivy / tmp Spark) accessibles en écriture.
RUN mkdir -p /opt/spark/work-dir /tmp/spark /home/spark/.ivy2 \
    && chown -R spark:spark /opt/spark/work-dir /tmp/spark /home/spark

WORKDIR /opt/spark/work-dir
