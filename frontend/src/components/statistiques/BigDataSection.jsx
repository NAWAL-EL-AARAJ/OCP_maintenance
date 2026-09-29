import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { Database, AlertOctagon, Activity, Clock } from "lucide-react";
import { getBigDataSummary } from "../../services/statisticsService";
import Card, { CardHeader } from "../ui/Card";
import { Th, Tr } from "../ui/Table";
import Skeleton from "../ui/Skeleton";
import EtatBadge from "../EtatBadge";

const COULEUR_BARRE = "#0f6b47"; // vert de la marque, identique au graphique "par type"
const ETATS = ["Bon état", "Surveillance", "Critique"];

const nombre = (n) => (n ?? 0).toLocaleString("fr-FR");
const dateHeure = (iso) => (iso ? new Date(iso).toLocaleString("fr-FR") : "—");

function Indicateur({ icon: Icon, label, valeur, detail }) {
  return (
    <Card>
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
          <Icon size={18} />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-xl font-bold text-gray-800 tabular-nums truncate">{valeur}</p>
          {detail && <p className="text-xs text-gray-400 mt-0.5 truncate">{detail}</p>}
        </div>
      </div>
    </Card>
  );
}

function InfoBulle({ active, payload }) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-card px-3 py-2 text-xs">
      <p className="font-semibold text-gray-800 mb-1">{m.nom}</p>
      <p className="text-gray-600">
        {m.pct_critique} % de mesures Critique ({nombre(m.nb_critique)} sur {nombre(m.nb_predictions)})
      </p>
    </div>
  );
}

export default function BigDataSection() {
  const [data, setData] = useState(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    getBigDataSummary()
      .then(setData)
      .catch(() => setErreur(true));
  }, []);

  const entete = (
    <div className="flex items-center gap-2 mt-8 mb-4">
      <Database size={18} className="text-brand-700" />
      <h2 className="font-semibold text-gray-800">Analyse Big Data</h2>
      <span className="text-xs text-gray-400">Couche Gold calculée par Spark à partir des flux Kafka</span>
    </div>
  );

  if (erreur || (data && !data.available)) {
    return (
      <section>
        {entete}
        <Card>
          <p className="text-sm text-gray-600">
            {data?.message || "Impossible de charger la synthèse Big Data pour le moment."}
          </p>
        </Card>
      </section>
    );
  }

  if (!data) {
    return (
      <section>
        {entete}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-3 w-24 mb-2" />
              <Skeleton className="h-6 w-16" />
            </Card>
          ))}
        </div>
      </section>
    );
  }

  const top = data.machine_plus_a_risque || {};
  const machines = (data.machine_stats || []).map((m) => ({ ...m, nom: m.machine_nom || `Machine #${m.machine_id}` }));

  return (
    <section>
      {entete}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Indicateur icon={Activity} label="Mesures analysées" valeur={nombre(data.total_predictions)} />
        <Indicateur
          icon={AlertOctagon}
          label="Passages en Critique"
          valeur={nombre(data.total_transitions_critique)}
          detail="Transitions depuis un autre état"
        />
        <Indicateur
          icon={AlertOctagon}
          label="Machine la plus à risque"
          valeur={top.machine_nom || (top.machine_id ? `#${top.machine_id}` : "—")}
          detail={top.score_risque != null ? `Score de risque ${top.score_risque}` : undefined}
        />
        <Indicateur icon={Clock} label="Données calculées le" valeur={dateHeure(data.generated_at)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader title="Répartition des états" subtitle="Sur l'ensemble des mesures" />
          <ul className="space-y-3">
            {ETATS.map((etat) => {
              const n = data.repartition_etats?.[etat] ?? 0;
              const pct = data.total_predictions ? (100 * n) / data.total_predictions : 0;
              return (
                <li key={etat} className="flex items-center justify-between gap-3">
                  <EtatBadge etat={etat} />
                  <span className="text-sm text-gray-800 tabular-nums">
                    {nombre(n)} <span className="text-gray-400">({pct.toFixed(1)} %)</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Part de mesures Critique par machine" subtitle="En % des mesures de chaque machine" />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={machines} margin={{ top: 20, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="nom" tick={{ fontSize: 12, fill: "#6b7280" }} axisLine={false} tickLine={false} />
              <YAxis unit=" %" tick={{ fontSize: 12, fill: "#6b7280" }} axisLine={false} tickLine={false} />
              <Tooltip content={<InfoBulle />} cursor={{ fill: "rgba(15, 107, 71, 0.06)" }} />
              <Bar dataKey="pct_critique" fill={COULEUR_BARRE} radius={[4, 4, 0, 0]} maxBarSize={40}>
                <LabelList
                  dataKey="pct_critique"
                  position="top"
                  formatter={(v) => `${v} %`}
                  style={{ fontSize: 12, fill: "#374151" }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card padded={false}>
        <div className="p-5 pb-4">
          <CardHeader title="Détail par machine" subtitle="Moyennes et maximums des capteurs sur toute la période" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 border-y border-gray-200">
              <tr>
                <Th>Machine</Th>
                <Th>Dernier état</Th>
                <Th className="text-right">Mesures</Th>
                <Th className="text-right">Critique</Th>
                <Th className="text-right">Surveillance</Th>
                <Th className="text-right">Temp. moy. / max</Th>
                <Th className="text-right">Vib. moy. / max</Th>
                <Th className="text-right">Pression moy.</Th>
              </tr>
            </thead>
            <tbody>
              {machines.map((m) => (
                <Tr key={m.machine_id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800">{m.nom}</p>
                    <p className="text-xs text-gray-400">Dernière mesure : {dateHeure(m.dernier_timestamp)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <EtatBadge etat={m.dernier_etat} />
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 tabular-nums">{nombre(m.nb_predictions)}</td>
                  <td className="px-4 py-3 text-right text-gray-800 tabular-nums">
                    {nombre(m.nb_critique)} <span className="text-gray-400">({m.pct_critique} %)</span>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-800 tabular-nums">
                    {nombre(m.nb_surveillance)} <span className="text-gray-400">({m.pct_surveillance} %)</span>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 tabular-nums">
                    {m.avg_temperature} / {m.max_temperature} °C
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 tabular-nums">
                    {m.avg_vibration} / {m.max_vibration} mm/s
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 tabular-nums">{m.avg_pression} bar</td>
                </Tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
