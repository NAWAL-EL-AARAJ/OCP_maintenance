import { useState, useEffect } from "react";
import { Bell, Check } from "lucide-react";
import { getNotifications, markNotificationRead } from "../services/notificationService";
import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, lu: true } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      <PageHeader title="Alertes" subtitle="Notifications générées automatiquement" />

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
      ) : notifications.length === 0 ? (
        <Card>
          <EmptyState icon={Bell} title="Aucune notification" />
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((n, i) => (
            <div
              key={n.id}
              style={{ animationDelay: `${i * 60}ms` }}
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
      )}
    </div>
  );
}
