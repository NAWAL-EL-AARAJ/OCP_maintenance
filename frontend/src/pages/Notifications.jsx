import { useState, useEffect, useCallback } from "react";
import { Bell, Check, CheckCheck } from "lucide-react";
import {
  getNotificationsPage,
  markNotificationRead,
  markAllNotificationsRead,
  signalerChangementNotifications,
} from "../services/notificationService";
import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";
import Pagination from "../components/ui/Pagination";

const PAGE_SIZE = 20;
const ONGLETS = [
  { value: "non_lues", label: "Non lues" },
  { value: "toutes", label: "Toutes" },
];

export default function Notifications() {
  const [statut, setStatut] = useState("non_lues");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1, non_lues: 0 });
  const [loading, setLoading] = useState(true);
  const [marquage, setMarquage] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await getNotificationsPage({ statut, page, page_size: PAGE_SIZE }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statut, page]);

  useEffect(() => {
    load();
  }, [load]);

  const changerOnglet = (valeur) => {
    setStatut(valeur);
    setPage(1);
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      // Reste visible (grisée) jusqu'au prochain chargement, pour ne pas faire sauter la liste.
      setData((prev) => ({
        ...prev,
        non_lues: Math.max(0, prev.non_lues - 1),
        items: prev.items.map((n) => (n.id === id ? { ...n, lu: true } : n)),
      }));
      signalerChangementNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAll = async () => {
    setMarquage(true);
    try {
      await markAllNotificationsRead();
      signalerChangementNotifications();
      setPage(1);
      await load();
    } catch (err) {
      console.error(err);
    } finally {
      setMarquage(false);
    }
  };

  return (
    <div>
      <PageHeader title="Alertes" subtitle="Une alerte par incident : passage d'une machine en état Critique">
        {data.non_lues > 0 && (
          <Button icon={CheckCheck} variant="secondary" loading={marquage} onClick={handleMarkAll}>
            Tout marquer comme lu
          </Button>
        )}
      </PageHeader>

      <div className="mb-4 inline-flex rounded-lg border border-gray-200 bg-white p-1">
        {ONGLETS.map((o) => (
          <button
            key={o.value}
            onClick={() => changerOnglet(o.value)}
            className={`px-4 py-1.5 text-sm rounded-md transition-colors ${
              statut === o.value ? "bg-brand-700 text-white" : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            {o.label}
            {o.value === "non_lues" && data.non_lues > 0 && (
              <span className="ml-1.5 tabular-nums">({data.non_lues})</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="flex items-center gap-4">
              <Skeleton className="w-9 h-9 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </Card>
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Bell}
            title={statut === "non_lues" ? "Aucune alerte non lue" : "Aucune notification"}
          />
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {data.items.map((n, i) => (
              <div
                key={n.id}
                style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                className={`flex items-start gap-4 p-4 rounded-xl border shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card animate-fade-in-up ${
                  n.lu ? "bg-white border-gray-200" : "bg-orange-50 border-orange-200"
                }`}
              >
                <div className={`relative mt-0.5 ${n.lu ? "text-gray-400" : "text-orange-600"}`}>
                  {!n.lu && (
                    <span className="animate-ping absolute inset-0 rounded-full bg-orange-400 opacity-40" />
                  )}
                  <Bell size={18} className="relative" />
                </div>
                <div className="flex-1">
                  <p className={`text-sm ${n.lu ? "text-gray-600" : "text-gray-800 font-medium"}`}>
                    {n.message}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(n.created_at).toLocaleString("fr-FR")}
                  </p>
                </div>
                {!n.lu && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="text-brand-700 hover:text-brand-800 hover:bg-brand-100 hover:scale-110 active:scale-90 rounded-md p-1.5 transition-all"
                    title="Marquer comme lue"
                  >
                    <Check size={18} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <Pagination
            page={page}
            pages={data.pages}
            total={data.total}
            onChange={setPage}
            label={statut === "non_lues" ? "alertes non lues" : "notifications"}
          />
        </>
      )}
    </div>
  );
}
