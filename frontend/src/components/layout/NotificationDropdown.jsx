import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  MessageSquare,
  ClipboardList,
  AlertCircle,
} from "lucide-react";
import { notificationService } from "../../services/notificationService";

function NotificationDropdown({ onClose }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loadNotifications = async () => {
    try {
      setError("");
      const data = await notificationService.getAll();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();

    const interval = setInterval(loadNotifications, 30000);

    return () => clearInterval(interval);
  }, []);

  const markAsRead = async (notification) => {
    try {
      if (!notification.isRead) {
        await notificationService.markAsRead(notification.id);

        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id
              ? { ...item, isRead: true }
              : item
          )
        );
      }

      onClose();

      if (notification.projectId) {
        navigate(`/projects/${notification.projectId}`);
      }
    } catch (err) {
      setError(err.message || "Failed to update notification.");
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );
    } catch (err) {
      setError(err.message || "Failed to mark notifications as read.");
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const unreadCount = notifications.filter(
    (item) => !item.isRead
  ).length;

  return (
    <div className="absolute right-0 top-12 z-50 w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
        <div>
          <h3 className="font-semibold text-slate-800">
            Notifications
          </h3>
          <p className="text-xs text-slate-500">
            {unreadCount} unread
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            <CheckCheck size={15} />
            Mark all read
          </button>
        )}
      </div>

      {/* Content */}
      <div className="max-h-[400px] overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-10 text-slate-500">
            <Loader2 size={20} className="mr-2 animate-spin" />
            Loading...
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 p-4 text-sm text-red-600">
            <AlertCircle size={16} />
            {error}
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-12 text-center">
            <Bell size={28} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              No notifications yet
            </p>
          </div>
        ) : (
          notifications.map((item) => (
            <button
              key={item.id}
              onClick={() => markAsRead(item)}
              className={`flex w-full gap-3 border-b border-slate-100 px-4 py-4 text-left transition hover:bg-slate-50 ${
                !item.isRead ? "bg-blue-50/50" : "bg-white"
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                {item.type === "COMMENT" ? (
                  <MessageSquare size={18} />
                ) : (
                  <ClipboardList size={18} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="break-words text-sm text-slate-800">
                  {item.message}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {formatDate(item.createdAt)}
                </p>

                {!item.isRead && (
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-600">
                    <span className="h-2 w-2 rounded-full bg-blue-600" />
                    Unread
                  </span>
                )}
              </div>
            </button>
          ))
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="border-t border-slate-100 px-4 py-3">
          <button
            onClick={loadNotifications}
            className="flex w-full items-center justify-center gap-2 text-sm text-slate-500 hover:text-blue-600"
          >
            <Check size={16} />
            Refresh notifications
          </button>
        </div>
      )}
    </div>
  );
}

export default NotificationDropdown;