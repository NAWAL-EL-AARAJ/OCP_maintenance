import { useEffect, useState } from "react";
import { getUnreadCount, NOTIFICATIONS_EVENT } from "../services/notificationService";

export const INTERVALLE_BADGE_MS = 30000;

// Nombre de notifications non lues, rafraîchi toutes les 30 s via un endpoint léger,
// et immédiatement quand la page Alertes signale un changement.
export default function useUnreadCount(actif = true) {
  const [nonLues, setNonLues] = useState(0);

  useEffect(() => {
    if (!actif) return undefined;
    let annule = false;
    const rafraichir = () =>
      getUnreadCount()
        .then((n) => !annule && setNonLues(n))
        .catch(() => {});

    rafraichir();
    const timer = setInterval(rafraichir, INTERVALLE_BADGE_MS);
    window.addEventListener(NOTIFICATIONS_EVENT, rafraichir);
    return () => {
      annule = true;
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_EVENT, rafraichir);
    };
  }, [actif]);

  return nonLues;
}
