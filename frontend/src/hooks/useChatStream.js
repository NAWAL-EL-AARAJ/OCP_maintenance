import { useCallback, useRef, useState } from "react";
import {
  streamChat, getConversations, getConversation, deleteConversation as deleteConversationApi, sendFeedback,
} from "../services/chatService";

let localIdCounter = 0;
const nextLocalId = () => `local-${++localIdCounter}`;

export function useChatStream() {
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [sending, setSending] = useState(false);
  const stopRef = useRef(null);

  const updateLastAssistant = useCallback((updater) => {
    setMessages((prev) => {
      const next = [...prev];
      const idx = next.map((m) => m.role).lastIndexOf("assistant");
      if (idx === -1) return prev;
      next[idx] = updater(next[idx]);
      return next;
    });
  }, []);

  const sendMessage = useCallback((text, pageContext) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setMessages((prev) => [
      ...prev,
      { id: nextLocalId(), role: "user", content: trimmed },
      { id: nextLocalId(), role: "assistant", content: "", toolCalls: [], pending: true, error: null },
    ]);

    stopRef.current = streamChat({ message: trimmed, conversationId, pageContext }, (event) => {
      switch (event.type) {
        case "conversation":
          setConversationId(event.conversation_id);
          break;
        case "text_delta":
          updateLastAssistant((m) => ({ ...m, content: m.content + event.text }));
          break;
        case "tool_call":
          updateLastAssistant((m) => ({
            ...m,
            toolCalls: [...m.toolCalls, { name: event.name, args: event.args, status: "running" }],
          }));
          break;
        case "tool_result":
          updateLastAssistant((m) => ({
            ...m,
            toolCalls: m.toolCalls.map((tc) =>
              tc.name === event.name && tc.status === "running"
                ? { ...tc, status: "done", success: event.success, result: event.result, error: event.error }
                : tc
            ),
          }));
          break;
        case "error":
          updateLastAssistant((m) => ({ ...m, pending: false, error: { code: event.code, message: event.message } }));
          setSending(false);
          break;
        case "done":
          updateLastAssistant((m) => ({ ...m, pending: false }));
          setSending(false);
          break;
        default:
          break;
      }
    });
  }, [conversationId, sending, updateLastAssistant]);

  const stop = useCallback(() => {
    stopRef.current?.();
    updateLastAssistant((m) => ({ ...m, pending: false }));
    setSending(false);
  }, [updateLastAssistant]);

  const startNewConversation = useCallback(() => {
    setConversationId(null);
    setMessages([]);
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
    } catch {
      // silencieux : la liste d'historique n'est pas critique
    }
  }, []);

  const openConversation = useCallback(async (id) => {
    const data = await getConversation(id);
    setConversationId(data.id);
    setMessages(
      data.messages.map((m) => ({
        id: m.id, role: m.role, content: m.content || "",
        toolCalls: (m.tool_calls || []).map((tc) => ({ ...tc, status: "done", success: !tc.error })),
        pending: false, error: null, feedback: m.feedback,
      }))
    );
  }, []);

  const removeConversation = useCallback(async (id) => {
    await deleteConversationApi(id);
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (id === conversationId) startNewConversation();
  }, [conversationId, startNewConversation]);

  const giveFeedback = useCallback(async (messageId, feedback) => {
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, feedback } : m)));
    try {
      await sendFeedback(messageId, feedback);
    } catch {
      // best-effort : on ne bloque pas l'UI si ça échoue
    }
  }, []);

  return {
    conversationId, messages, conversations, sending,
    sendMessage, stop, startNewConversation, loadConversations, openConversation, removeConversation, giveFeedback,
  };
}
