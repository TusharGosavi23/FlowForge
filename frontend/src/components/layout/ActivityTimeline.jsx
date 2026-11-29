import { useEffect, useState } from "react";
import { activityService } from "../../services/activityService";
import {
  Activity,
  Loader2,
  AlertCircle,
  PlusCircle,
  RefreshCw,
  Trash2,
  MessageSquare,
  Pencil,
} from "lucide-react";

function ActivityTimeline({ projectId }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadActivities = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await activityService.getByProject(projectId);
      setActivities(data || []);
    } catch (err) {
      setError(err.message || "Failed to load activity history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, [projectId]);

  const getIcon = (action) => {
    if (action === "TASK_CREATED") return PlusCircle;
    if (action === "TASK_DELETED") return Trash2;
    if (action === "STATUS_CHANGED") return RefreshCw;
    if (action === "COMMENT_ADDED") return MessageSquare;
    return Pencil;
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 text-slate-500">
        <Loader2 className="mr-2 animate-spin" size={18} />
        Loading activity...
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity size={20} className="text-indigo-600" />
          <h3 className="text-lg font-semibold text-slate-800">
            Activity History
          </h3>
        </div>

        <button
          onClick={loadActivities}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
          title="Refresh activity"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {activities.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No activity recorded yet.
        </p>
      ) : (
        <div className="relative space-y-5">
          {activities.map((item, index) => {
            const Icon = getIcon(item.action);

            return (
              <div key={item.id} className="relative flex gap-3">
                {index !== activities.length - 1 && (
                  <div className="absolute left-[15px] top-9 h-full w-px bg-slate-200" />
                )}

                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <Icon size={15} />
                </div>

                <div className="min-w-0 flex-1 pb-2">
                  <p className="text-sm font-medium text-slate-800">
                    {item.details}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.actorEmail}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {formatDate(item.createdAt)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ActivityTimeline;