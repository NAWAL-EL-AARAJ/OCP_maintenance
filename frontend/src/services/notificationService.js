import api from "./api";

export const getNotifications = async () => {
  const response = await api.get("/notifications/");
  return response.data;
};

export const markNotificationRead = async (id) => {
  const response = await api.put(`/notifications/${id}/read`);
  return response.data;
};
// Événement émis quand le nombre de non lues change (badge du menu)
export const NOTIFICATIONS_EVENT = "notifications:updated";
export const signalerChangementNotifications = () => window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));

// Notifications paginées : { items, total, page, page_size, pages, non_lues }
export const getNotificationsPage = async ({ statut = "non_lues", page = 1, page_size = 20 } = {}) => {
  const params = new URLSearchParams({ statut, page, page_size });
  const response = await api.get(`/notifications/page?${params.toString()}`);
  return response.data;
};

export const getUnreadCount = async () => {
  const response = await api.get("/notifications/unread-count");
  return response.data.non_lues;
};

export const markAllNotificationsRead = async () => {
  const response = await api.put("/notifications/read-all");
  return response.data;
};
