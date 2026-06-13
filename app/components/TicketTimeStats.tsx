type Ticket = {
  id: string;
  ticket_number?: string | null;
  created_at?: string | null;
  opened_at?: string | null;
  closed_at?: string | null;
  open_duration_minutes?: number | null;
  status_id?: number | null;
  assigned_by?: string | null;
};

type Props = {
  tickets: Ticket[];
  userRole?: string;
};

function getMinutes(ticket: Ticket) {
  if (ticket.open_duration_minutes) return ticket.open_duration_minutes;

  const start = ticket.opened_at || ticket.created_at;

  if (!start) return 0;

  const end = ticket.closed_at ? new Date(ticket.closed_at) : new Date();

  return Math.max(
    1,
    Math.round((end.getTime() - new Date(start).getTime()) / 60000),
  );
}

function formatDuration(minutes: number) {
  if (!minutes || minutes <= 0) return "0 min";

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) return `${mins} min`;

  return `${hours} h ${mins} min`;
}

export default function TicketTimeStats({ tickets, userRole }: Props) {
  const openTickets = tickets.filter((ticket) => ticket.status_id !== 3);
  const closedTickets = tickets.filter((ticket) => ticket.status_id === 3);

  const averageOpen =
    openTickets.length > 0
      ? Math.round(
          openTickets.reduce((sum, ticket) => sum + getMinutes(ticket), 0) /
            openTickets.length,
        )
      : 0;

  const averageClosed =
    closedTickets.length > 0
      ? Math.round(
          closedTickets.reduce((sum, ticket) => sum + getMinutes(ticket), 0) /
            closedTickets.length,
        )
      : 0;

  const oldestOpen = [...openTickets].sort(
    (a, b) => getMinutes(b) - getMinutes(a),
  )[0];

  return (
    <div className="bg-white rounded-xl shadow p-5 border border-gray-200">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-[#0F41A6]">
          Tiempos de atención
        </h3>

        <p className="text-sm text-gray-500">
          {userRole === "admin"
            ? "Resumen general de tiempos del equipo."
            : "Resumen de tus tiempos de atención."}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
          <p className="text-xs text-gray-500">Promedio abiertos</p>
          <p className="text-xl font-bold text-[#0F41A6]">
            {formatDuration(averageOpen)}
          </p>
        </div>

        <div className="rounded-xl bg-green-50 border border-green-100 p-4">
          <p className="text-xs text-gray-500">Promedio cerrados</p>
          <p className="text-xl font-bold text-green-700">
            {formatDuration(averageClosed)}
          </p>
        </div>

        <div className="rounded-xl bg-orange-50 border border-orange-100 p-4">
          <p className="text-xs text-gray-500">Más antiguo abierto</p>
          <p className="text-xl font-bold text-orange-700">
            {oldestOpen ? formatDuration(getMinutes(oldestOpen)) : "Sin datos"}
          </p>
          {oldestOpen && (
            <p className="mt-1 text-xs text-gray-500">
              {oldestOpen.ticket_number || oldestOpen.id}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}