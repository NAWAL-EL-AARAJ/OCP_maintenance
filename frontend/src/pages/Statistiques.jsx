import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Users as UsersIcon, AlertOctagon } from "lucide-react";
import { getStatistics } from "../services/statisticsService";
import EtatBadge from "../components/EtatBadge";
import PageHeader from "../components/ui/PageHeader";
import Card, { CardHeader } from "../components/ui/Card";
import { Th, Tr } from "../components/ui/Table";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import BigDataSection from "../components/statistiques/BigDataSection";

export default function Statistiques() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStatistics()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div>
        <PageHeader title="Statistiques" subtitle="Analyses avancées du parc et de l'activité" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <Skeleton className="h-4 w-40 mb-4" />
            <Skeleton className="h-56 w-full" />
          </Card>
          <Card>
            <Skeleton className="h-4 w-40 mb-4" />
            <Skeleton className="h-56 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Statistiques" subtitle="Analyses avancées du parc et de l'activité" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Répartition par site */}
        <Card padded={false}>
          <div className="p-5 pb-4">
            <CardHeader title="Répartition par site" subtitle="Parc machines, volume de prédictions et taux de criticité" />
          </div>
          {stats.par_site.length === 0 ? (
            <EmptyState title="Aucune donnée" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50/80 border-y border-gray-200">
                  <tr>
                    <Th>Site</Th>
                    <Th className="text-right">Machines</Th>
                    <Th className="text-right">Prédictions</Th>
                    <Th className="text-right">% Critique</Th>
                  </tr>
                </thead>
                <tbody>
                  {stats.par_site.map((s) => (
                    <Tr key={s.site}>
                      <td className="px-4 py-3 font-medium text-gray-800">{s.site}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{s.total_machines}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{s.total_predictions}</td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`font-semibold ${s.taux_critique > 0 ? "text-red-600" : "text-gray-400"}`}
                        >
                          {s.taux_critique}%
                        </span>
                      </td>
                    </Tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Répartition par type de machine */}
        <Card>
          <CardHeader title="Répartition par type de machine" />
          {stats.par_type.length === 0 ? (
            <EmptyState title="Aucune donnée" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stats.par_type}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="type" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="total_machines" name="Machines" fill="#0f6b47" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activité des utilisateurs */}
        <Card padded={false}>
          <div className="p-5 pb-4">
            <CardHeader title="Activité des utilisateurs" />
          </div>
          {stats.activite_utilisateurs.length === 0 ? (
            <EmptyState icon={UsersIcon} title="Aucune activité" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50/80 border-y border-gray-200">
                  <tr>
                    <Th>Utilisateur</Th>
                    <Th className="text-right">Prédictions</Th>
                    <Th className="text-right">Rapports</Th>
                  </tr>
                </thead>
                <tbody>
                  {stats.activite_utilisateurs.map((u) => (
                    <Tr key={u.nom}>
                      <td className="px-4 py-3 font-medium text-gray-800">{u.nom}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{u.total_predictions}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{u.total_reports}</td>
                    </Tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Machines les plus à risque */}
        <Card padded={false}>
          <div className="p-5 pb-4">
            <CardHeader title="Machines les plus à risque" subtitle="Probabilité moyenne de panne la plus élevée" />
          </div>
          {stats.machines_a_risque.length === 0 ? (
            <EmptyState icon={AlertOctagon} title="Aucune prédiction enregistrée" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50/80 border-y border-gray-200">
                  <tr>
                    <Th>Machine</Th>
                    <Th>État</Th>
                    <Th className="text-right">Proba. moyenne</Th>
                  </tr>
                </thead>
                <tbody>
                  {stats.machines_a_risque.map((m) => (
                    <Tr key={`${m.nom}-${m.numero}`}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{m.nom} ({m.numero})</p>
                        <p className="text-xs text-gray-400">{m.site}</p>
                      </td>
                      <td className="px-4 py-3">
                        <EtatBadge etat={m.etat} />
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-800">
                        {(m.probabilite_moyenne * 100).toFixed(0)}%
                      </td>
                    </Tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <BigDataSection />
    </div>
  );
}
