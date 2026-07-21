import { useState, useEffect } from "react";
import { Activity, CheckCircle, AlertTriangle, AlertOctagon } from "lucide-react";
import { getMachines } from "../services/machineService";
import { createPrediction } from "../services/predictionService";
import EtatBadge from "../components/EtatBadge";

const EMPTY_FORM = {
  machine_id: "",
  temperature: "",
  vibration: "",
  pression: "",
  heures_fonctionnement: "",
  regime_horaire: "",
};

const ETAT_ICONS = {
  "Bon état": CheckCircle,
  "Surveillance": AlertTriangle,
  "Critique": AlertOctagon,
};

export default function NewPrediction() {
  const [machines, setMachines] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    getMachines().then(setMachines).catch(console.error);
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setResult(null);
    try {
      const data = await createPrediction({
        machine_id: parseInt(form.machine_id),
        temperature: parseFloat(form.temperature),
        vibration: parseFloat(form.vibration),
        pression: parseFloat(form.pression),
        heures_fonctionnement: parseFloat(form.heures_fonctionnement),
        regime_horaire: parseFloat(form.regime_horaire),
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur lors de la prédiction");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm(EMPTY_FORM);
    setResult(null);
    setError("");
  };

  const Icon = result ? ETAT_ICONS[result.etat] : null;

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Nouvelle prédiction</h1>
        <p className="text-gray-500 mt-1">Analyse de l'état d'une machine à partir des données capteurs</p>
      </div>

      {!result ? (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          {error && (
            <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Machine</label>
            <select
              name="machine_id"
              value={form.machine_id}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
            >
              <option value="">Sélectionner une machine</option>
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nom} ({m.numero})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Température (°C)</label>
              <input
                type="number"
                step="0.1"
                name="temperature"
                value={form.temperature}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vibration (mm/s)</label>
              <input
                type="number"
                step="0.1"
                name="vibration"
                value={form.vibration}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pression (bar)</label>
              <input
                type="number"
                step="0.1"
                name="pression"
                value={form.pression}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Heures de fonctionnement</label>
              <input
                type="number"
                step="1"
                name="heures_fonctionnement"
                value={form.heures_fonctionnement}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Régime horaire</label>
              <input
                type="number"
                step="0.1"
                name="regime_horaire"
                value={form.regime_horaire}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
          >
            <Activity size={18} />
            {loading ? "Analyse en cours..." : "Lancer la prédiction"}
          </button>
        </form>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            {Icon && (
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  result.etat === "Bon état"
                    ? "bg-green-100 text-green-700"
                    : result.etat === "Surveillance"
                    ? "bg-orange-100 text-orange-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                <Icon size={26} />
              </div>
            )}
            <div>
              <p className="text-sm text-gray-500">Résultat de la prédiction</p>
              <EtatBadge etat={result.etat} />
            </div>
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm border-b border-gray-100 pb-2">
              <span className="text-gray-500">Probabilité</span>
              <span className="font-semibold text-gray-800">{(result.probabilite * 100).toFixed(1)}%</span>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">Recommandations</p>
              <p className="text-sm text-gray-800 bg-gray-50 p-3 rounded-lg">{result.recommandations}</p>
            </div>
          </div>

          <button
            onClick={handleReset}
            className="w-full bg-green-700 hover:bg-green-800 text-white font-medium py-2.5 rounded-lg transition"
          >
            Nouvelle prédiction
          </button>
        </div>
      )}
    </div>
  );
}