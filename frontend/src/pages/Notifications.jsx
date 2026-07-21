import { useState, useEffect } from "react";
import { Bell, Check } from "lucide-react";
import { getNotifications, markNotificationRead } from "../services/notificationService";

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
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Alertes</h1>
        <p className="text-gray-500 mt-1">Notifications générées automatiquement</p>
      </div>

      {loading ? (
        <p className="text-gray-400">Chargement...</p>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
          Aucune notification
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-4 p-4 rounded-xl border ${
                n.lu ? "bg-white border-gray-200" : "bg-orange-50 border-orange-200"
              }`}
            >
              <div className={`mt-0.5 ${n.lu ? "text-gray-400" : "text-orange-600"}`}>
                <Bell size={18} />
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
                  className="text-green-700 hover:text-green-800"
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