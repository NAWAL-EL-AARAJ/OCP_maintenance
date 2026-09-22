import { useNavigate } from "react-router-dom";
import EtatBadge from "../EtatBadge";

/** Liste cliquable, affichée quand l'assistant a appelé list_machines. */
export default function MachineListCard({ data }) {
  const navigate = useNavigate();
  if (!data || !data.machines?.length) {
    return <p className="text-sm text-gray-400">Aucune machine ne correspond.</p>;
  }

  return (
    <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white overflow-hidden">
      {data.machines.map((m) => (
        <button
          key={m.id}
          onClick={() => navigate("/machines")}
          className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-gray-50 transition-colors"
        >
          <div>
            <p className="text-sm font-medium text-gray-800">{m.nom}</p>
            <p className="text-xs text-gray-400">{m.numero} · {m.site}</p>
          </div>
          <EtatBadge etat={m.etat} />
        </button>
      ))}
    </div>
  );
}
