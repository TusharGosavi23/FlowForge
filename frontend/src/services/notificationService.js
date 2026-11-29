import { apiRequest } from "./api";

export const notificationService = {
  getAll: () => apiRequest("/api/notifications"),

  getUnreadCount: () => apiRequest("/api/notifications/unread-count"),

  markAsRead: (id) =>
    apiRequest(`/api/notifications/${id}/read`, {
      method: "PUT",
    }),

  markAllAsRead: () =>
    apiRequest("/api/notifications/read-all", {
      method: "PUT",
    }),
};