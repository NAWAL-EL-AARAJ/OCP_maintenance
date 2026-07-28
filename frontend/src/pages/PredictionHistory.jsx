import { useState, useEffect } from "react";
import { History } from "lucide-react";
import { getPredictions } from "../services/predictionService";
import { getMachines } from "../services/machineService";
import EtatBadge from "../components/EtatBadge";
import PageHeader from "../components/ui/PageHeader";
import { Select } from "../components/ui/Field";
import Table, { Th, Tr } from "../components/ui/Table";
import { TableSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";

const MOIS_OPTIONS = Array.from({ length: 12 }).map((_, i) => {
  const value = String(i + 1).padStart(2, "0");
  const label = new Date(2000, i, 1).toLocaleDateString("fr-FR", { month: "long" });
  return { value, label: label.charAt(0).toUpperCase() + label.slice(1) };
});

const CURRENT_YEAR = new Date().getFullYear();
const ANNEE_OPTIONS = Array.from({ length: 6 }).map((_, i) => String(CURRENT_YEAR - i));

export default function PredictionHistory() {
  const [predictions, setPredictions] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [machineFilter, setMachineFilter] = useState("");
  const [etatFilter, setEtatFilter] = useState("");
  const [moisFilter, setMoisFilter] = useState("");
  const [anneeFilter, setAnneeFilter] = useState("");

  useEffect(() => {
    getMachines().then(setMachines).catch(console.error);
  }, []);

  const loadPredictions = async () => {
    setLoading(true);
    try {
      const filters = {};
      if (machineFilter) filters.machine_id = machineFilter;
      if (etatFilter) filters.etat = etatFilter;
      if (moisFilter) filters.mois = moisFilter;
      if (anneeFilter) filters.annee = anneeFilter;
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
  }, [machineFilter, etatFilter, moisFilter, anneeFilter]);

  const getMachineName = (id) => {
    const m = machines.find((m) => m.id === id);
    return m ? `${m.nom} (${m.numero})` : `#${id}`;
  };

  return (
    <div>
      <PageHeader title="Historique des prédictions" subtitle="Toutes les prédictions enregistrées" />

      <div className="mb-4 flex gap-3">
        <Select
          value={machineFilter}
          onChange={(e) => setMachineFilter(e.target.value)}
          className="w-auto text-sm"
        >
          <option value="">Toutes les machines</option>
          {machines.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nom} ({m.numero})
            </option>
          ))}
        </Select>

        <Select
          value={etatFilter}
          onChange={(e) => setEtatFilter(e.target.value)}
          className="w-auto text-sm"
        >
          <option value="">Tous les états</option>
          <option value="Bon état">Bon état</option>
          <option value="Surveillance">Surveillance</option>
          <option value="Critique">Critique</option>
        </Select>

        <Select
          value={moisFilter}
          onChange={(e) => setMoisFilter(e.target.value)}
          className="w-auto text-sm"
        >
          <option value="">Tous les mois</option>
          {MOIS_OPTIONS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </Select>

        <Select
          value={anneeFilter}
          onChange={(e) => setAnneeFilter(e.target.value)}
          className="w-auto text-sm"
        >
          <option value="">Toutes les années</option>
          {ANNEE_OPTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
      </div>

      <Table>
        <thead className="bg-gray-50/80 border-b border-gray-200">
          <tr>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Date</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Machine</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">État</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Probabilité</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Recommandations</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : predictions.length === 0 ? (
            <tr>
              <td colSpan={5}>
                <EmptyState icon={History} title="Aucune prédiction trouvée" />
              </td>
            </tr>
          ) : (
            predictions.map((p, i) => (
              <Tr key={p.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px] text-gray-600">
                  {new Date(p.created_at).toLocaleString("fr-FR")}
                </td>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px] font-medium text-gray-800">
                  {getMachineName(p.machine_id)}
                </td>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px]">
                  <EtatBadge etat={p.etat} />
                </td>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px] text-gray-600">
                  {(p.probabilite * 100).toFixed(1)}%
                </td>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px] text-gray-500 max-w-xs lg:max-w-md truncate">
                  {p.recommandations}
                </td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
}
