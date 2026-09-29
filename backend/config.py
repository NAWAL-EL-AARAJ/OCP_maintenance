from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str = "sqlite:///./ocp_maintenance.db"
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    mail_username: str
    mail_password: str
    mail_from: str
    mail_port: int = 587
    mail_server: str = "smtp.gmail.com"

    groq_api_key: str = ""
    chatbot_model: str = "openai/gpt-oss-20b"
    chat_rate_limit_per_minute: int = 8
    chat_max_tool_iterations: int = 6
    chat_request_timeout_s: int = 60
    chat_history_messages: int = 20

    # --- Big Data (Kafka + MinIO) ---
    kafka_bootstrap_servers: str = "localhost:9092"   # écrasé par docker-compose.yml en conteneur
    minio_endpoint: str = "http://localhost:9000"     # idem
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin123"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()