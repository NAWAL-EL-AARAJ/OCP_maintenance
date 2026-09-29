import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, CheckCircle, AlertTriangle, AlertOctagon, ClipboardPlus } from "lucide-react";
import { getMachines } from "../services/machineService";
import { createPrediction } from "../services/predictionService";
import EtatBadge from "../components/EtatBadge";
import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import { Field, Input, Select } from "../components/ui/Field";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import { useChatPageContext } from "../context/ChatPageContext";
import { useAuth } from "../context/AuthContext";
import { buildTaskPrefill, peutCreerTache } from "../utils/taskPrefill";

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
  Surveillance: AlertTriangle,
  Critique: AlertOctagon,
};

const ETAT_ICON_STYLES = {
  "Bon état": "bg-green-100 text-green-700",
  Surveillance: "bg-orange-100 text-orange-700",
  Critique: "bg-red-100 text-red-700",
};

export default function NewPrediction() {
  const [machines, setMachines] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const { setPageContext, clearPageContext } = useChatPageContext();

  useEffect(() => {
    getMachines().then(setMachines).catch(console.error);
  }, []);

  // La machine sélectionnée dans le formulaire devient "cette machine" pour l'assistant.
  useEffect(() => {
    if (form.machine_id) setPageContext({ machine_id: Number(form.machine_id) });
    else clearPageContext();
    return () => clearPageContext();
  }, [form.machine_id, setPageContext, clearPageContext]);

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
    <div>
      <PageHeader
        title="Nouvelle prédiction"
        subtitle="Analyse de l'état d'une machine à partir des données capteurs"
      />

      {!result ? (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <Alert type="error">{error}</Alert>}

            <Field label="Machine" className="lg:max-w-md">
              <Select name="machine_id" value={form.machine_id} onChange={handleChange} required>
                <option value="">Sélectionner une machine</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nom} ({m.numero})
                  </option>
                ))}
              </Select>
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <Field label="Température (°C)">
                <Input
                  type="number"
                  step="0.1"
                  name="temperature"
                  value={form.temperature}
                  onChange={handleChange}
                  required
                />
              </Field>

              <Field label="Vibration (mm/s)">
                <Input
                  type="number"
                  step="0.1"
                  name="vibration"
                  value={form.vibration}
                  onChange={handleChange}
                  required
                />
              </Field>

              <Field label="Pression (bar)">
                <Input
                  type="number"
                  step="0.1"
                  name="pression"
                  value={form.pression}
                  onChange={handleChange}
                  required
                />
              </Field>

              <Field label="Heures de fonctionnement">
                <Input
                  type="number"
                  step="1"
                  name="heures_fonctionnement"
                  value={form.heures_fonctionnement}
                  onChange={handleChange}
                  required
                />
              </Field>

              <Field label="Régime horaire">
                <Input
                  type="number"
                  step="0.1"
                  name="regime_horaire"
                  value={form.regime_horaire}
                  onChange={handleChange}
                  required
                />
              </Field>
            </div>

            <Button
              type="submit"
              icon={Activity}
              loading={loading}
              fullWidth
              className="lg:flex lg:w-auto lg:mx-auto lg:px-10"
            >
              {loading ? "Analyse en cours..." : "Lancer la prédiction"}
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            {Icon && (
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${ETAT_ICON_STYLES[result.etat]}`}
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

          <div className="space-y-2">
            {peutCreerTache(result, user?.role) && (
              <Button
                icon={ClipboardPlus}
                variant="secondary"
                fullWidth
                onClick={() => navigate("/tasks", { state: { prefill: buildTaskPrefill(result) } })}
              >
                Créer une tâche de maintenance
              </Button>
            )}
            <Button onClick={handleReset} fullWidth>
              Nouvelle prédiction
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
