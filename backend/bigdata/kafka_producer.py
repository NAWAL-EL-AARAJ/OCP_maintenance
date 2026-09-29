# backend/bigdata/kafka_producer.py
import json
import logging
from kafka import KafkaProducer
from kafka.errors import KafkaError
from config import settings

logger = logging.getLogger(__name__)

_producer = None


def get_producer() -> KafkaProducer:
    """Crée le producer Kafka une seule fois (singleton), réutilisé à chaque appel."""
    global _producer
    if _producer is None:
        _producer = KafkaProducer(
            bootstrap_servers=settings.kafka_bootstrap_servers,
            value_serializer=lambda v: json.dumps(v, default=str).encode("utf-8"),
        )
    return _producer


def publish_event(topic: str, event: dict) -> None:
    """
    Publie un événement sur un topic Kafka, de façon non-bloquante.
    N'importe quelle erreur Kafka est loguée mais ne fait jamais planter l'appelant :
    la partie Big Data est un "bonus", elle ne doit jamais casser une prédiction réelle.
    """
    try:
        producer = get_producer()
        producer.send(topic, value=event)
        producer.flush(timeout=2)  # évite l'accumulation silencieuse en mémoire
    except KafkaError as e:
        logger.warning(f"Impossible de publier sur Kafka (topic={topic}): {e}")
    except Exception as e:
        logger.warning(f"Erreur inattendue lors de la publication Kafka (topic={topic}): {e}")