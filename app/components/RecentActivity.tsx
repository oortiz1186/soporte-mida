type Activity = {
  id: number;
  activity_type: string;
  description?: string | null;
  advisor_name?: string | null;
  created_at?: string | null;
  ticket_number?: string | null;
};

type Props = {
  activities: Activity[];
};

function getActivityIcon(type: string) {
  if (type === "comment_added") return "💬";
  if (type === "status_changed") return "🔄";
  if (type === "ticket_closed") return "✅";
  return "📝";
}

export default function RecentActivity({ activities }: Props) {
  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-4 md:p-6 border border-[#618FCE]/20 max-h-[300px] overflow-y-auto">
      <h2 className="text-xl font-bold text-[#0F41A6] mb-4">
        Actividad reciente
      </h2>

      {activities.length === 0 && (
        <p className="text-sm text-[#0F41A6]/70">
          Aún no hay actividad registrada.
        </p>
      )}

      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
        {activities.slice(0, 6).map((activity) => (
          <div
            key={activity.id}
            className="bg-white rounded-lg border border-[#618FCE]/20 p-3 text-[#0F41A6]"
          >
            <div className="flex gap-3">
              <span className="text-xl">
                {getActivityIcon(activity.activity_type)}
              </span>

              <div className="flex-1">
                <p className="text-sm font-semibold">
                  {activity.ticket_number && (
                    <span className="text-[#0540F2] font-bold">
                      {activity.ticket_number} -{" "}
                    </span>
                  )}
                  {activity.description || activity.activity_type}
                </p>

                <p className="text-xs text-[#0F41A6]/60 mt-1">
                  {activity.advisor_name || "Sistema"} ·{" "}
                  {activity.created_at
                    ? new Date(activity.created_at).toLocaleString()
                    : ""}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
