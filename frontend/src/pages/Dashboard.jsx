import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Cog, CheckCircle, AlertTriangle, AlertOctagon, Activity, Bell } from "lucide-react";
import { getDashboardSummary, getDashboardStats } from "../services/dashboardService";
import StatCard from "../components/StatCard";
import PageHeader from "../components/ui/PageHeader";
import Card, { CardHeader } from "../components/ui/Card";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";

const ETAT_COLORS = {
  "Bon état": "#15803d",
  Surveillance: "#ea580c",
  Critique: "#dc2626",
};

const AXIS_TICK = { fontSize: 12, fill: "#9ca3af" };

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-lifted px-3 py-2 text-xs min-w-[120px]">
      {label && <p className="text-gray-400 mb-1.5">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color || entry.payload?.fill }}
            />
            <span className="text-gray-500">{entry.name}</span>
            <span className="font-semibold text-gray-800 ml-auto tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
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
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Vue d'ensemble de la plateforme" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="flex items-center gap-4">
              <Skeleton className="w-12 h-12 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-12" />
                <Skeleton className="h-3 w-20" />
              </div>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <Skeleton className="h-4 w-40 mb-4" />
            <Skeleton className="h-64 w-full" />
          </Card>
          <Card>
            <Skeleton className="h-4 w-56 mb-4" />
            <Skeleton className="h-64 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  const repartitionData = Object.entries(stats?.repartition_etats || {}).map(
    ([etat, count]) => ({ name: etat, value: count })
  );
  const totalRepartition = repartitionData.reduce((sum, d) => sum + d.value, 0);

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
      <PageHeader title="Dashboard" subtitle="Vue d'ensemble de la plateforme" />

      {/* Cards résumé */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard
          icon={Cog}
          label="Machines"
          value={summary.total_machines}
          color="gray"
          style={{ animationDelay: "0ms" }}
          onClick={() => navigate("/machines")}
        />
        <StatCard
          icon={CheckCircle}
          label="Bon état"
          value={summary.machines_bon_etat}
          color="green"
          style={{ animationDelay: "60ms" }}
          onClick={() => navigate("/machines?etat=Bon état")}
        />
        <StatCard
          icon={AlertTriangle}
          label="Surveillance"
          value={summary.machines_surveillance}
          color="orange"
          style={{ animationDelay: "120ms" }}
          onClick={() => navigate("/machines?etat=Surveillance")}
        />
        <StatCard
          icon={AlertOctagon}
          label="Critique"
          value={summary.machines_critique}
          color="red"
          style={{ animationDelay: "180ms" }}
          onClick={() => navigate("/machines?etat=Critique")}
        />
        <StatCard
          icon={Activity}
          label="Prédictions"
          value={summary.total_predictions}
          color="gray"
          style={{ animationDelay: "240ms" }}
          onClick={() => navigate("/predictions")}
        />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Répartition des états */}
        <Card>
          <CardHeader title="Répartition des états" />
          {totalRepartition === 0 ? (
            <EmptyState title="Aucune donnée" />
          ) : (
            <>
              <div className="relative">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={repartitionData.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={3}
                      stroke="#fff"
                      strokeWidth={2}
                    >
                      {repartitionData
                        .filter((d) => d.value > 0)
                        .map((entry) => (
                          <Cell key={entry.name} fill={ETAT_COLORS[entry.name] || "#9ca3af"} />
                        ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <p className="text-2xl font-bold text-gray-800 leading-tight">{totalRepartition}</p>
                  <p className="text-xs text-gray-400">machines</p>
                </div>
              </div>
              <div className="flex justify-center gap-4 mt-2 flex-wrap">
                {repartitionData.map((d) => (
                  <div key={d.name} className="flex items-center gap-1.5 text-xs">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: ETAT_COLORS[d.name] || "#9ca3af" }}
                    />
                    <span className="text-gray-500">{d.name}</span>
                    <span className="font-semibold text-gray-800 tabular-nums">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        {/* Historique mensuel */}
        <Card>
          <CardHeader title="Historique mensuel des prédictions" />
          {historiqueData.length === 0 ? (
            <EmptyState title="Aucune donnée" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={historiqueData}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#158055" />
                    <stop offset="100%" stopColor="#0d4530" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="mois" tick={AXIS_TICK} axisLine={{ stroke: "#e5e7eb" }} tickLine={false} />
                <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={28} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f9fafb" }} />
                <Bar
                  dataKey="predictions"
                  name="Prédictions"
                  fill="url(#barGradient)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Évolution des risques */}
      <Card>
        <CardHeader title="Évolution du risque (probabilité %)" />
        {evolutionData.length === 0 ? (
          <EmptyState title="Aucune donnée" />
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={evolutionData}>
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f6b47" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0f6b47" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={AXIS_TICK} axisLine={{ stroke: "#e5e7eb" }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="probabilite"
                name="Probabilité (%)"
                stroke="#0f6b47"
                strokeWidth={2}
                fill="url(#areaGradient)"
                dot={{ r: 4, fill: "#0f6b47", stroke: "#fff", strokeWidth: 2 }}
                activeDot={{ r: 6, fill: "#0f6b47", stroke: "#fff", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* Dernières alertes */}
      {summary.dernieres_alertes?.length > 0 && (
        <Card className="mt-6">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Bell size={18} className="text-orange-600" />
                Dernières alertes
              </span>
            }
          />
          <ul className="space-y-2">
            {summary.dernieres_alertes.map((msg, i) => (
              <li key={i} className="text-sm text-gray-600 bg-orange-50 px-3 py-2 rounded-lg">
                {msg}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
