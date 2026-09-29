// Prépare le formulaire "Nouvelle tâche" à partir d'une prédiction.
// Utilisé par le bouton "Créer une tâche" (historique et résultat d'une prédiction),
// transmis à la page Tâches via l'état de navigation de react-router.

export const ROLES_TACHES = ["admin", "maintenance"];

export function peutCreerTache(prediction, role) {
  return Boolean(prediction) && prediction.etat !== "Bon état" && ROLES_TACHES.includes(role);
}

function dateDansJours(jours, maintenant = new Date()) {
  const d = new Date(maintenant);
  d.setDate(d.getDate() + jours);
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const jour = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mois}-${jour}`;
}

export function buildTaskPrefill(prediction, maintenant = new Date()) {
  const critique = prediction.etat === "Critique";
  const confiance = Math.round(prediction.probabilite * 100);
  return {
    machine_id: String(prediction.machine_id),
    prediction_id: prediction.id,
    priorite: critique ? "haute" : "normale",
    // Critique : sous 24 h ; Surveillance : inspection préventive sous 7 jours
    due_date: dateDansJours(critique ? 1 : 7, maintenant),
    description:
      `Suite à la prédiction #${prediction.id} (${prediction.etat}, confiance ${confiance} %). ` +
      `Mesures : température ${prediction.temperature} °C, vibration ${prediction.vibration} mm/s, ` +
      `pression ${prediction.pression} bar. ` +
      (prediction.recommandations || ""),
  };
}
