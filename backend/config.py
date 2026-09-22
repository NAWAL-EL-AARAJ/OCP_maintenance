from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str = "sqlite:///./ocp_maintenance.db"
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    seuil_alerte: float = 0.75

    mail_username: str
    mail_password: str
    mail_from: str
    mail_port: int = 587
    mail_server: str = "smtp.gmail.com"

    # --- Assistant Maintenance (Groq, API compatible OpenAI) ---
    # Gemini abandonné : compte bloqué en 403 par un flag anti-abus persistant chez Google.
    groq_api_key: str = ""
    chatbot_model: str = "openai/gpt-oss-20b"  # supporte le tool calling, vérifié sur console.groq.com
    chat_rate_limit_per_minute: int = 8      # requêtes /api/chat par utilisateur et par minute
    chat_max_tool_iterations: int = 6        # tours outil -> LLM maximum par question
    chat_request_timeout_s: int = 60         # durée maximale d'une réponse complète
    chat_history_messages: int = 20          # derniers messages renvoyés au LLM

    class Config:
        env_file = ".env"

settings = Settings()