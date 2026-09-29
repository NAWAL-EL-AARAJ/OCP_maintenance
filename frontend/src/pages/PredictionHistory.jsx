import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { History, ClipboardPlus } from "lucide-react";
import { getPredictionsPage } from "../services/predictionService";
import { getMachines } from "../services/machineService";
import EtatBadge from "../components/EtatBadge";
import PageHeader from "../components/ui/PageHeader";
import { Select } from "../components/ui/Field";
import Table, { Th, Tr } from "../components/ui/Table";
import { TableSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Pagination from "../components/ui/Pagination";
import { useAuth } from "../context/AuthContext";
import { buildTaskPrefill, peutCreerTache } from "../utils/taskPrefill";

const MOIS_OPTIONS = Array.from({ length: 12 }).map((_, i) => {
  const value = String(i + 1).padStart(2, "0");
  const label = new Date(2000, i, 1).toLocaleDateString("fr-FR", { month: "long" });
  return { value, label: label.charAt(0).toUpperCase() + label.slice(1) };
});

const CURRENT_YEAR = new Date().getFullYear();
const ANNEE_OPTIONS = Array.from({ length: 6 }).map((_, i) => String(CURRENT_YEAR - i));

const PAGE_SIZE = 50;

const SOURCE_OPTIONS = [
  { value: "manuelles", label: "Prédictions manuelles" },
  { value: "simulateur", label: "Simulateur IoT" },
  { value: "toutes", label: "Toutes les sources" },
];

export default function PredictionHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [predictions, setPredictions] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [machineFilter, setMachineFilter] = useState("");
  const [etatFilter, setEtatFilter] = useState("");
  const [moisFilter, setMoisFilter] = useState("");
  const [anneeFilter, setAnneeFilter] = useState("");
  // Par défaut : prédictions faites à la main (le simulateur en produit plusieurs par seconde)
  const [sourceFilter, setSourceFilter] = useState("manuelles");
  const [changementsOnly, setChangementsOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });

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
      filters.source = sourceFilter;
      filters.changements_only = changementsOnly;
      filters.page = page;
      filters.page_size = PAGE_SIZE;
      const data = await getPredictionsPage(filters);
      setPredictions(data.items);
      setMeta({ total: data.total, pages: data.pages });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPredictions();
  }, [machineFilter, etatFilter, moisFilter, anneeFilter, sourceFilter, changementsOnly, page]);

  // Un changement de filtre ramène toujours à la première page.
  const filtre = (setter) => (e) => {
    setter(e.target.type === "checkbox" ? e.target.checked : e.target.value);
    setPage(1);
  };

  const getMachineName = (id) => {
    const m = machines.find((m) => m.id === id);
    return m ? `${m.nom} (${m.numero})` : `#${id}`;
  };

  return (
    <div>
      <PageHeader title="Historique des prédictions" subtitle="Toutes les prédictions enregistrées" />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select value={sourceFilter} onChange={filtre(setSourceFilter)} className="w-auto text-sm">
          {SOURCE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>

        <Select
          value={machineFilter}
          onChange={filtre(setMachineFilter)}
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
          onChange={filtre(setEtatFilter)}
          className="w-auto text-sm"
        >
          <option value="">Tous les états</option>
          <option value="Bon état">Bon état</option>
          <option value="Surveillance">Surveillance</option>
          <option value="Critique">Critique</option>
        </Select>

        <Select
          value={moisFilter}
          onChange={filtre(setMoisFilter)}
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
          onChange={filtre(setAnneeFilter)}
          className="w-auto text-sm"
        >
          <option value="">Toutes les années</option>
          {ANNEE_OPTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>

        <label className="inline-flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={changementsOnly}
            onChange={filtre(setChangementsOnly)}
            className="rounded border-gray-300 text-brand-700 focus:ring-brand-700/30"
          />
          Changements d'état uniquement
        </label>
      </div>

      <Table>
        <thead className="bg-gray-50/80 border-b border-gray-200">
          <tr>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Date</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Machine</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">État</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Probabilité</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Recommandations</Th>
            <Th className="text-right lg:px-6 lg:py-4 lg:text-sm">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableSkeleton rows={6} cols={6} />
          ) : predictions.length === 0 ? (
            <tr>
              <td colSpan={6}>
                <EmptyState icon={History} title="Aucune prédiction trouvée" />
              </td>
            </tr>
          ) : (
            predictions.map((p, i) => (
              <Tr key={p.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px] text-gray-600">
                  {new Date(p.created_at).toLocaleString("fr-FR")}
                  {p.source === "simulateur" && (
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 text-xs">Simulateur</span>
                  )}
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
                <td className="px-4 py-3 lg:px-6 lg:py-4 text-right">
                  {peutCreerTache(p, user?.role) && (
                    <button
                      onClick={() => navigate("/tasks", { state: { prefill: buildTaskPrefill(p) } })}
                      title="Créer une tâche de maintenance à partir de cette prédiction"
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:bg-brand-700/10 rounded-md px-2 py-1 transition-colors"
                    >
                      <ClipboardPlus size={14} /> Créer une tâche
                    </button>
                  )}
                </td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>

      {!loading && (
        <Pagination page={page} pages={meta.pages} total={meta.total} onChange={setPage} label="prédictions" />
      )}
    </div>
  );
}
