import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Loader2, ThumbsUp, ThumbsDown, Database, AlertCircle } from "lucide-react";
import ToolResultCard from "./ToolResultCard";

const TOOL_LABELS = {
  list_machines: "Consultation des machines",
  get_machine_status: "Consultation de l'état de la machine",
  get_sensor_history: "Consultation de l'historique capteur",
  get_active_alerts: "Consultation des alertes",
  get_fleet_summary: "Consultation du résumé de la flotte",
  explain_prediction: "Analyse de la prédiction",
  simulate_prediction: "Simulation en cours",
};

function ToolCallIndicator({ toolCall }) {
  const label = TOOL_LABELS[toolCall.name] || toolCall.name;
  return (
    <div className="mb-2">
      <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1.5">
        {toolCall.status === "running" ? (
          <Loader2 size={12} className="animate-spin" />
        ) : (
          <Database size={12} />
        )}
        <span>{toolCall.status === "running" ? `${label}...` : label}</span>
      </div>
      {toolCall.status === "done" && (
        <ToolResultCard name={toolCall.name} result={toolCall.result} success={toolCall.success} error={toolCall.error} />
      )}
    </div>
  );
}

export default function ChatMessage({ message, onFeedback }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] bg-brand-700 text-white rounded-2xl rounded-br-sm px-3.5 py-2 text-sm">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[90%] w-full">
        {message.toolCalls?.map((tc, i) => <ToolCallIndicator key={`${tc.name}-${i}`} toolCall={tc} />)}

        {message.content && (
          <div className="chat-markdown bg-gray-100 rounded-2xl rounded-bl-sm px-3.5 py-2 text-sm text-gray-800">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}

        {message.pending && !message.content && (
          <div className="flex items-center gap-1.5 text-gray-400 text-sm px-1">
            <Loader2 size={14} className="animate-spin" /> Réflexion...
          </div>
        )}

        {message.error && (
          <div className="flex items-center gap-1.5 text-red-600 text-xs mt-1 px-1">
            <AlertCircle size={13} /> {message.error.message}
          </div>
        )}

        {!message.pending && message.content && !isUser && (
          <div className="flex items-center gap-1 mt-1 px-1">
            <button
              onClick={() => onFeedback(message.id, "up")}
              aria-label="Réponse utile"
              className={`p-1 rounded transition-colors ${message.feedback === "up" ? "text-brand-700 bg-brand-50" : "text-gray-300 hover:text-gray-500"}`}
            >
              <ThumbsUp size={13} />
            </button>
            <button
              onClick={() => onFeedback(message.id, "down")}
              aria-label="Réponse pas utile"
              className={`p-1 rounded transition-colors ${message.feedback === "down" ? "text-red-600 bg-red-50" : "text-gray-300 hover:text-gray-500"}`}
            >
              <ThumbsDown size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
