const SUGGESTIONS = [
  "Machines critiques",
  "Alertes non lues",
  "Résumé de la flotte",
  "Explique la dernière prédiction critique",
  "Comment fonctionne le décapage ?",
];

export default function QuickSuggestions({ onPick }) {
  return (
    <div className="flex flex-wrap gap-1.5 px-1">
      {SUGGESTIONS.map((s) => (
        <button
          key={s}
          onClick={() => onPick(s)}
          className="text-xs px-2.5 py-1.5 rounded-full border border-gray-200 text-gray-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50 transition-colors"
        >
          {s}
        </button>
      ))}
    </div>
  );
}
