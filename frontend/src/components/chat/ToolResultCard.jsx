import MachineCard from "./MachineCard";
import MachineListCard from "./MachineListCard";
import AlertList from "./AlertList";
import SensorMiniChart from "./SensorMiniChart";
import DocSearchResults from "./DocSearchResults";

/** Aiguille chaque résultat d'outil vers sa carte riche dédiée, ou un aperçu
 * neutre pour les outils sans rendu spécifique (explain_prediction, simulate_prediction...). */
export default function ToolResultCard({ name, result, success, error }) {
  if (!success) {
    return <p className="text-xs text-red-500 italic">{error || "L'outil a échoué."}</p>;
  }

  switch (name) {
    case "get_machine_status":
      return <MachineCard data={result} />;
    case "list_machines":
      return <MachineListCard data={result} />;
    case "get_active_alerts":
      return <AlertList data={result} />;
    case "get_sensor_history":
      return <SensorMiniChart data={result} />;
    case "search_documentation":
      return <DocSearchResults data={result} />;
    default:
      return null; // les autres outils (explain_prediction, simulate_prediction, get_fleet_summary)
      // sont déjà entièrement expliqués en texte par le modèle, pas besoin de carte brute.
  }
}
