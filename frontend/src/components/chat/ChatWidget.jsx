import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Plus, History, Send, Square, Trash2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useChatPageContext } from "../../context/ChatPageContext";
import { useChatStream } from "../../hooks/useChatStream";
import ChatMessage from "./ChatMessage";
import QuickSuggestions from "./QuickSuggestions";

export default function ChatWidget() {
  const { user } = useAuth();
  const { pageContext } = useChatPageContext();
  const {
    messages, conversations, sending,
    sendMessage, stop, startNewConversation, loadConversations, openConversation, removeConversation, giveFeedback,
  } = useChatStream();

  const [open, setOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      loadConversations();
    }
  }, [open, loadConversations]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && typeof el.scrollTo === "function") {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!user) return null; // widget uniquement pour les utilisateurs connectés

  const handleSend = (text) => {
    sendMessage(text, pageContext);
    setInput("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Fermer l'assistant" : "Ouvrir l'assistant maintenance"}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-brand-700 text-white shadow-lifted flex items-center justify-center hover:bg-brand-800 active:scale-95 transition-all"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Assistant Maintenance"
          className="fixed bottom-24 right-6 z-50 w-[calc(100vw-3rem)] max-w-sm h-[70vh] max-h-[600px] bg-white rounded-2xl shadow-lifted border border-gray-200 flex flex-col overflow-hidden animate-scale-in"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50 shrink-0">
            <p className="font-semibold text-gray-800 text-sm">Assistant Maintenance</p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowHistory((v) => !v)}
                aria-label="Historique des conversations"
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors"
              >
                <History size={16} />
              </button>
              <button
                onClick={() => { startNewConversation(); setShowHistory(false); }}
                aria-label="Nouvelle conversation"
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {showHistory ? (
            <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
              {conversations.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">Aucune conversation pour l'instant.</p>
              ) : (
                conversations.map((c) => (
                  <div key={c.id} className="flex items-center gap-1 group">
                    <button
                      onClick={() => { openConversation(c.id); setShowHistory(false); }}
                      className="flex-1 text-left px-2.5 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 truncate transition-colors"
                    >
                      {c.title || "Nouvelle conversation"}
                    </button>
                    <button
                      onClick={() => removeConversation(c.id)}
                      aria-label="Supprimer la conversation"
                      className="p-1.5 rounded-lg text-gray-300 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin px-3 py-3 space-y-3">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-4">
                    <MessageCircle size={28} className="text-brand-200" />
                    <p className="text-sm text-gray-500">
                      Pose une question sur l'état du parc, une machine, ou une alerte.
                    </p>
                    <QuickSuggestions onPick={handleSend} />
                  </div>
                ) : (
                  messages.map((m) => <ChatMessage key={m.id} message={m} onFeedback={giveFeedback} />)
                )}
              </div>

              <form onSubmit={handleSubmit} className="border-t border-gray-100 p-2.5 flex items-end gap-2 shrink-0">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(input);
                    }
                  }}
                  placeholder="Écris ta question..."
                  rows={1}
                  disabled={sending}
                  className="flex-1 resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-700/30 disabled:bg-gray-50 max-h-24"
                />
                {sending ? (
                  <button
                    type="button"
                    onClick={stop}
                    aria-label="Arrêter la génération"
                    className="shrink-0 w-9 h-9 rounded-xl bg-gray-200 text-gray-600 flex items-center justify-center hover:bg-gray-300 transition-colors"
                  >
                    <Square size={14} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Envoyer"
                    className="shrink-0 w-9 h-9 rounded-xl bg-brand-700 text-white flex items-center justify-center hover:bg-brand-800 disabled:opacity-40 disabled:hover:bg-brand-700 transition-colors"
                  >
                    <Send size={14} />
                  </button>
                )}
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
