import { useState, useEffect } from "react";
import Modal from "./ui/Modal";
import EtatBadge from "./EtatBadge";
import Skeleton from "./ui/Skeleton";
import { getPredictionsPage } from "../services/predictionService";

// Seules les dernières prédictions sont chargées (le simulateur en produit des milliers).
const DERNIERES = 100;
import { useChatPageContext } from "../context/ChatPageContext";

export default function MachineDetailsModal({ machine, onClose }) {
  const [predictions, setPredictions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const { setPageContext, clearPageContext } = useChatPageContext();

  useEffect(() => {
    getPredictionsPage({ machine_id: machine.id, source: "toutes", page_size: DERNIERES })
      .then((data) => {
        setPredictions(data.items);
        setTotal(data.total);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [machine.id]);

  // Pendant que cette modale est ouverte, l'assistant sait à quelle machine
  // "cette machine" fait référence dans les questions de l'utilisateur.
  useEffect(() => {
    setPageContext({ machine_id: machine.id });
    return () => clearPageContext();
  }, [machine.id, setPageContext, clearPageContext]);

  const latest = predictions[0];
  const avgProba = predictions.length
    ? predictions.reduce((sum, p) => sum + p.probabilite, 0) / predictions.length
    : null;

  return (
    <Modal title={`${machine.nom} (${machine.numero})`} onClose={onClose} maxWidth="max-w-lg">
      <div className="space-y-5">
        {/* Infos générales */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-400">Type</p>
            <p className="font-medium text-gray-800">{machine.type}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Site</p>
            <p className="font-medium text-gray-800">{machine.site}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Date d'installation</p>
            <p className="font-medium text-gray-800">
              {new Date(machine.date_installation).toLocaleDateString("fr-FR")}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1">État actuel</p>
            <EtatBadge etat={machine.etat} />
          </div>
        </div>

        <div className="border-t border-gray-100 pt-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-3">Historique des prédictions</h3>

          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : predictions.length === 0 ? (
            <p className="text-sm text-gray-400">Aucune prédiction enregistrée pour cette machine.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-lg font-bold text-gray-800">{total.toLocaleString("fr-FR")}</p>
                  <p className="text-xs text-gray-500">Prédictions</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-lg font-bold text-gray-800">{(avgProba * 100).toFixed(0)}%</p>
                  <p className="text-xs text-gray-500">
                    Proba. moyenne{total > predictions.length ? ` (${predictions.length} dernières)` : ""}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 flex flex-col items-center justify-center gap-1">
                  <p className="text-xs text-gray-500">Dernier état</p>
                  <EtatBadge etat={latest.etat} />
                </div>
              </div>

              <p className="text-xs font-medium text-gray-500 mb-2">
                Dernières valeurs mesurées ({new Date(latest.created_at).toLocaleDateString("fr-FR")})
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 bg-gray-50 rounded-lg p-3 text-sm">
                <div>
                  <span className="text-gray-400">Température : </span>
                  <span className="font-medium text-gray-800">{latest.temperature} °C</span>
                </div>
                <div>
                  <span className="text-gray-400">Vibration : </span>
                  <span className="font-medium text-gray-800">{latest.vibration} mm/s</span>
                </div>
                <div>
                  <span className="text-gray-400">Pression : </span>
                  <span className="font-medium text-gray-800">{latest.pression} bar</span>
                </div>
                <div>
                  <span className="text-gray-400">Heures fonct. : </span>
                  <span className="font-medium text-gray-800">{latest.heures_fonctionnement} h</span>
                </div>
                <div>
                  <span className="text-gray-400">Régime horaire : </span>
                  <span className="font-medium text-gray-800">{latest.regime_horaire}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
