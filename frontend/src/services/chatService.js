import api, { API_BASE_URL } from "./api";

export const getConversations = async () => {
  const response = await api.get("/api/chat/conversations");
  return response.data;
};

export const getConversation = async (id) => {
  const response = await api.get(`/api/chat/conversations/${id}`);
  return response.data;
};

export const deleteConversation = async (id) => {
  await api.delete(`/api/chat/conversations/${id}`);
};

export const sendFeedback = async (messageId, feedback) => {
  await api.post(`/api/chat/messages/${messageId}/feedback`, { feedback });
};

/**
 * Envoie un message et stream la réponse (SSE) via fetch — EventSource ne permet
 * pas d'envoyer le header Authorization, donc on parse le flux nous-mêmes.
 *
 * onEvent(event) est appelé pour chaque événement reçu : {type: "text_delta"|"tool_call"|
 * "tool_result"|"error"|"done"|"conversation", ...}.
 * Retourne une fonction "stop" pour annuler la requête en cours.
 */
export function streamChat({ message, conversationId, pageContext }, onEvent) {
  const controller = new AbortController();
  const token = localStorage.getItem("token");

  (async () => {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message,
          conversation_id: conversationId ?? null,
          page_context: pageContext ?? null,
        }),
        signal: controller.signal,
      });
    } catch (err) {
      if (err.name !== "AbortError") {
        onEvent({ type: "error", code: "network", message: "Impossible de contacter le serveur." });
      }
      return;
    }

    if (response.status === 429) {
      const retryAfter = response.headers.get("Retry-After") || "quelques instants";
      onEvent({ type: "error", code: "quota", message: `Trop de requêtes, réessaie dans ${retryAfter}s.` });
      return;
    }
    if (!response.ok) {
      onEvent({ type: "error", code: "generic", message: `Erreur serveur (${response.status}).` });
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const blocks = buffer.split("\n\n");
        buffer = blocks.pop(); // dernier bloc potentiellement incomplet, on le garde pour la suite

        for (const block of blocks) {
          const dataLine = block.split("\n").find((l) => l.startsWith("data: "));
          if (!dataLine) continue;
          const payload = dataLine.slice(6).trim();
          if (!payload || payload === "{}") continue;
          try {
            onEvent(JSON.parse(payload));
          } catch {
            // ligne SSE malformée, on ignore plutôt que de casser tout le flux
          }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        onEvent({ type: "error", code: "network", message: "Connexion interrompue." });
      }
    }
  })();

  return () => controller.abort();
}
