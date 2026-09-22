import { useNavigate } from "react-router-dom";
import { BookOpen } from "lucide-react";

/** Passages de documentation trouvés par search_documentation, chacun avec sa
 * citation (source + section) — jamais un extrait sans provenance affichée. */
export default function DocSearchResults({ data }) {
  const navigate = useNavigate();
  if (!data || !data.results?.length) {
    return <p className="text-sm text-gray-400">Aucun passage pertinent trouvé dans la documentation.</p>;
  }

  return (
    <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white overflow-hidden">
      {data.results.map((r, i) => (
        <button
          key={i}
          onClick={() => navigate("/documentation")}
          className="w-full flex items-start gap-2 px-3 py-2 text-left hover:bg-gray-50 transition-colors"
        >
          <span className="mt-0.5 shrink-0 rounded-full p-1 text-brand-700 bg-brand-50">
            <BookOpen size={12} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-brand-700">
              {r.source} — {r.section}
            </p>
            <p className="text-sm text-gray-600 line-clamp-2">{r.extrait}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
