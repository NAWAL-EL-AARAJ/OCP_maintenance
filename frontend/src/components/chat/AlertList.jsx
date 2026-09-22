import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";

const SEVERITY_STYLES = {
  critical: "text-red-600 bg-red-50",
  warning: "text-orange-600 bg-orange-50",
  info: "text-blue-600 bg-blue-50",
};

/** Liste d'alertes cliquables, affichée quand l'assistant a appelé get_active_alerts. */
export default function AlertList({ data }) {
  const navigate = useNavigate();
  if (!data || !data.alerts?.length) {
    return <p className="text-sm text-gray-400">Aucune alerte à afficher.</p>;
  }

  return (
    <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white overflow-hidden">
      {data.alerts.map((a) => (
        <button
          key={a.id}
          onClick={() => navigate("/notifications")}
          className="w-full flex items-start gap-2 px-3 py-2 text-left hover:bg-gray-50 transition-colors"
        >
          <span className={`mt-0.5 shrink-0 rounded-full p-1 ${SEVERITY_STYLES[a.severity] || "text-gray-500 bg-gray-100"}`}>
            <AlertTriangle size={12} />
          </span>
          <div className="min-w-0">
            <p className={`text-sm ${!a.lu ? "font-medium text-gray-800" : "text-gray-500"} truncate`}>{a.message}</p>
            <p className="text-xs text-gray-400">{new Date(a.created_at).toLocaleString("fr-FR")}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
