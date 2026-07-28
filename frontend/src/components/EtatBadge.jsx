const STYLES = {
  "Bon état": "bg-green-50 text-green-700 ring-1 ring-inset ring-green-200",
  Surveillance: "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200",
  Critique: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",
};

const DOT_COLORS = {
  "Bon état": "bg-green-600",
  Surveillance: "bg-orange-500",
  Critique: "bg-red-600",
};

export default function EtatBadge({ etat }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
        STYLES[etat] || "bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-200"
      }`}
    >
      <span className="relative flex w-1.5 h-1.5">
        {etat === "Critique" && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
        )}
        <span className={`relative w-1.5 h-1.5 rounded-full ${DOT_COLORS[etat] || "bg-gray-400"}`} />
      </span>
      {etat}
    </span>
  );
}
