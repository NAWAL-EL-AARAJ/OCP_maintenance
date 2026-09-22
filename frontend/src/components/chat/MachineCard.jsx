import { Gauge } from "lucide-react";
import EtatBadge from "../EtatBadge";

/** Carte machine affichée quand l'assistant a appelé get_machine_status. */
export default function MachineCard({ data }) {
  if (!data || data.error) {
    return <p className="text-sm text-red-600">{data?.error || "Machine introuvable."}</p>;
  }
  const { machine, derniere_prediction: pred } = data;

  return (
    <div className="border border-gray-200 rounded-xl p-3 bg-white">
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="font-semibold text-gray-800 text-sm">{machine.nom}</p>
          <p className="text-xs text-gray-400">{machine.numero} · {machine.site}</p>
        </div>
        <EtatBadge etat={machine.etat} />
      </div>

      {pred ? (
        <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
          <div className="bg-gray-50 rounded-lg p-2">
            <p className="text-gray-400">Probabilité</p>
            <p className="font-semibold text-gray-800 flex items-center gap-1">
              <Gauge size={12} /> {Math.round(pred.probabilite * 100)}%
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-2">
            <p className="text-gray-400">Mesuré le</p>
            <p className="font-semibold text-gray-800">
              {new Date(pred.created_at).toLocaleDateString("fr-FR")}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-gray-400 mt-1">Aucune prédiction enregistrée pour cette machine.</p>
      )}
    </div>
  );
}
