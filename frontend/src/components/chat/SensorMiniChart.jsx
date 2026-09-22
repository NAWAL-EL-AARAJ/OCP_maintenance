import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

/** Mini-graphe, affiché quand l'assistant a appelé get_sensor_history. */
export default function SensorMiniChart({ data }) {
  if (!data || !data.points?.length) {
    return <p className="text-sm text-gray-400">Pas de mesure sur cette période.</p>;
  }

  const points = data.points.map((p) => ({
    date: new Date(p.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
    valeur: p.valeur,
  }));

  return (
    <div className="border border-gray-200 rounded-xl p-3 bg-white">
      <p className="text-xs text-gray-500 mb-1">
        {data.sensor} <span className="text-gray-400">({data.unite})</span>
      </p>
      <div style={{ width: "100%", height: 120 }}>
        <ResponsiveContainer>
          <LineChart data={points} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
            <XAxis dataKey="date" fontSize={10} tickLine={false} axisLine={false} />
            <YAxis fontSize={10} tickLine={false} axisLine={false} width={32} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            <Line type="monotone" dataKey="valeur" stroke="#0f6b47" strokeWidth={2} dot={{ r: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
