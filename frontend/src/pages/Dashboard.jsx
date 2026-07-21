import { useState, useEffect } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Cog, CheckCircle, AlertTriangle, AlertOctagon, Activity, Bell } from "lucide-react";
import { getDashboardSummary, getDashboardStats } from "../services/dashboardService";
import StatCard from "../components/StatCard";

const ETAT_COLORS = {
  "Bon état": "#15803d",
  "Surveillance": "#ea580c",
  "Critique": "#dc2626",
};

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [summaryData, statsData] = await Promise.all([
          getDashboardSummary(),
          getDashboardStats(),
        ]);
        setSummary(summaryData);
        setStats(statsData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <div className="text-gray-400">Chargement du dashboard...</div>;
  }

  const repartitionData = Object.entries(stats?.repartition_etats || {}).map(
    ([etat, count]) => ({ name: etat, value: count })
  );

  const historiqueData = Object.entries(stats?.historique_mensuel || {}).map(
    ([mois, count]) => ({ mois, predictions: count })
  );

  const evolutionData = (stats?.evolution_risques || []).map((p, i) => ({
    index: i + 1,
    date: p.date,
    probabilite: Math.round(p.probabilite * 100),
    etat: p.etat,
  }));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500 mt-1">Vue d'ensemble de la plateforme</p>
      </div>

      {/* Cards résumé */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard icon={Cog} label="Machines" value={summary.total_machines} color="gray" />
        <StatCard icon={CheckCircle} label="Bon état" value={summary.machines_bon_etat} color="green" />
        <StatCard icon={AlertTriangle} label="Surveillance" value={summary.machines_surveillance} color="orange" />
        <StatCard icon={AlertOctagon} label="Critique" value={summary.machines_critique} color="red" />
        <StatCard icon={Activity} label="Prédictions" value={summary.total_predictions} color="gray" />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Répartition des états */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Répartition des états</h3>
          {repartitionData.every((d) => d.value === 0) ? (
            <p className="text-gray-400 text-sm text-center py-12">Aucune donnée</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={repartitionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                >
                  {repartitionData.map((entry, index) => (
                    <Cell key={index} fill={ETAT_COLORS[entry.name] || "#9ca3af"} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Historique mensuel */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Historique mensuel des prédictions</h3>
          {historiqueData.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-12">Aucune donnée</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={historiqueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="mois" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="predictions" fill="#15803d" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Évolution des risques */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Évolution du risque (probabilité %)</h3>
        {evolutionData.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-12">Aucune donnée</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={evolutionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="probabilite"
                name="Probabilité (%)"
                stroke="#15803d"
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Dernières alertes */}
      {summary.dernieres_alertes?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mt-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Bell size={18} className="text-orange-600" />
            Dernières alertes
          </h3>
          <ul className="space-y-2">
            {summary.dernieres_alertes.map((msg, i) => (
              <li key={i} className="text-sm text-gray-600 bg-orange-50 px-3 py-2 rounded-lg">
                {msg}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}