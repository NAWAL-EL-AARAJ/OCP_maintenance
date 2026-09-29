import { ChevronLeft, ChevronRight } from "lucide-react";

// Pagination simple : "Précédent / Page x sur y / Suivant" + nombre total d'éléments.
export default function Pagination({ page, pages, total, onChange, label = "éléments" }) {
  if (!total) return null;
  const bouton =
    "inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border border-gray-200 bg-white text-gray-700 " +
    "hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mt-4 text-sm text-gray-500">
      <span>
        {total.toLocaleString("fr-FR")} {label}
      </span>
      <div className="flex items-center gap-2">
        <button className={bouton} disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={16} /> Précédent
        </button>
        <span className="px-2 tabular-nums">
          Page {page} sur {pages}
        </span>
        <button className={bouton} disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Suivant <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
