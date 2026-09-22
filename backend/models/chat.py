from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base


class ChatConversation(Base):
    __tablename__ = "chat_conversations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(150), nullable=True)  # dérivé du 1er message, "Nouvelle conversation" par défaut
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User")
    messages = relationship(
        "ChatMessage", back_populates="conversation",
        cascade="all, delete-orphan", order_by="ChatMessage.id",
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("chat_conversations.id"), nullable=False, index=True)

    # "user" | "assistant" | "system" (rarement persisté) — jamais "tool" en tant que role
    # séparé : les appels d'outils d'un tour assistant sont stockés dans tool_calls,
    # rattachés au message assistant qui les a déclenchés.
    role = Column(String(20), nullable=False)
    content = Column(Text, nullable=True)  # peut être vide/null si le message n'est que des tool_calls

    # Liste JSON des appels d'outils de ce tour, pour l'audit et le ré-affichage :
    # [{"name": "get_machine_status", "args": {...}, "result": {...}, "error": null, "duration_ms": 340}, ...]
    tool_calls = Column(JSON, nullable=True)

    feedback = Column(String(10), nullable=True)  # "up" | "down" | null — uniquement sur les messages assistant
    created_at = Column(DateTime, default=datetime.utcnow)

    conversation = relationship("ChatConversation", back_populates="messages")


class ChatToolAuditLog(Base):
    """Journal d'audit des appels d'outils, indépendant de l'historique affiché.
    Volontairement SANS ForeignKey vers chat_conversations/chat_messages (ON DELETE
    n'existe pas dessus) : si l'utilisateur supprime une conversation, la trace
    d'audit (qui a appelé quel outil, avec quels paramètres, quand) doit rester."""
    __tablename__ = "chat_tool_audit_log"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    user_role = Column(String(20), nullable=False)  # rôle au moment de l'appel
    conversation_id = Column(Integer, nullable=True, index=True)
    tool_name = Column(String(100), nullable=False, index=True)
    arguments = Column(JSON, nullable=True)
    success = Column(Boolean, nullable=False, default=True)
    error_message = Column(String(500), nullable=True)
    duration_ms = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
