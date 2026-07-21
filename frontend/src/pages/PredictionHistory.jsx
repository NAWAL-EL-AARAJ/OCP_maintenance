import { useState, useEffect } from "react";
import { getPredictions } from "../services/predictionService";
import { getMachines } from "../services/machineService";
import EtatBadge from "../components/EtatBadge";

export default function PredictionHistory() {
  const [predictions, setPredictions] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [machineFilter, setMachineFilter] = useState("");
  const [etatFilter, setEtatFilter] = useState("");

  useEffect(() => {
    getMachines().then(setMachines).catch(console.error);
  }, []);

  const loadPredictions = async () => {
    setLoading(true);
    try {
      const filters = {};
      if (machineFilter) filters.machine_id = machineFilter;
      if (etatFilter) filters.etat = etatFilter;
      const data = await getPredictions(filters);
      setPredictions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPredictions();
  }, [machineFilter, etatFilter]);

  const getMachineName = (id) => {
    const m = machines.find((m) => m.id === id);
    return m ? `${m.nom} (${m.numero})` : `#${id}`;
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Historique des prédictions</h1>
        <p className="text-gray-500 mt-1">Toutes les prédictions enregistrées</p>
      </div>

      <div className="mb-4 flex gap-3">
        <select
          value={machineFilter}
          onChange={(e) => setMachineFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
        >
          <option value="">Toutes les machines</option>
          {machines.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nom} ({m.numero})
            </option>
          ))}
        </select>

        <select
          value={etatFilter}
          onChange={(e) => setEtatFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
        >
          <option value="">Tous les états</option>
          <option value="Bon état">Bon état</option>
          <option value="Surveillance">Surveillance</option>
          <option value="Critique">Critique</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Machine</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">État</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Probabilité</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Recommandations</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-400">
                  Chargement...
                </td>
              </tr>
            ) : predictions.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-400">
                  Aucune prédiction trouvée
                </td>
              </tr>
            ) : (
              predictions.map((p) => (
                <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(p.created_at).toLocaleString("fr-FR")}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {getMachineName(p.machine_id)}
                  </td>
                  <td className="px-4 py-3">
                    <EtatBadge etat={p.etat} />
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {(p.probabilite * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">
                    {p.recommandations}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}