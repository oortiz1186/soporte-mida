type Ticket = {
  id: string;
  ticket_number?: string | null;
  company_name?: string | null;
  client_name?: string | null;
  system_contpaqi?: string | null;
  subject?: string | null;
  priority?: string | null;
  status_id?: number | null;
  assigned_by?: string | null;
  created_at?: string | null;
};

type TicketsTableProps = {
  tickets: Ticket[];
  onSelectTicket: (ticket: Ticket) => void;
  userRole?: string;
};

function getStatusLabel(statusId?: number | null) {
  if (statusId === 1) return "Abierto";
  if (statusId === 2) return "En proceso";
  if (statusId === 3) return "Cerrado";
  return "Sin estatus";
}

function getStatusClass(statusId?: number | null) {
  if (statusId === 1) {
    return "bg-blue-100 text-blue-700 border-blue-200";
  }

  if (statusId === 2) {
    return "bg-yellow-100 text-yellow-700 border-yellow-200";
  }

  if (statusId === 3) {
    return "bg-green-100 text-green-700 border-green-200";
  }

  return "bg-gray-100 text-gray-700 border-gray-200";
}

function getPriorityLabel(priority?: string | null) {
  if (!priority) return "Sin prioridad";
  return priority;
}

function getPriorityClass(priority?: string | null) {
  const value = priority?.toLowerCase();

  if (value === "baja") {
    return "bg-green-100 text-green-700 border-green-200";
  }

  if (value === "media") {
    return "bg-yellow-100 text-yellow-700 border-yellow-200";
  }

  if (value === "alta") {
    return "bg-orange-100 text-orange-700 border-orange-200";
  }

  if (value === "urgente") {
    return "bg-red-100 text-red-700 border-red-200";
  }

  return "bg-gray-100 text-gray-700 border-gray-200";
}

export default function TicketsTable({
  tickets,
  onSelectTicket,
  userRole,
}: TicketsTableProps) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-4 md:p-5 mt-4 border border-slate-200">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-[#0F41A6]">Tickets recientes</h2>
        <p className="text-sm text-slate-500 mt-1">
          Lista de tickets registrados y asignados.
        </p>
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                Ticket
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                Empresa
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                Asunto
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                Prioridad
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                Estatus
              </th>
              {userRole === "admin" && <th className="py-3 px-4">Asesor</th>}
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                Fecha
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                Acción
              </th>
            </tr>
          </thead>

          <tbody>
            {tickets.map((ticket, index) => (
              <tr
                key={ticket.id}
                className="border-b border-slate-100 text-slate-700 hover:bg-slate-50 transition"
              >
                <td className="py-4 px-4">
                  <span className="font-bold text-[#0540F2] text-base">
                    {ticket.ticket_number || "-"}
                  </span>
                </td>
                <td className="py-3 px-4 font-semibold text-slate-800">
                  {ticket.company_name || ticket.client_name || "-"}
                </td>
                <td className="py-3 px-4 text-slate-500">
                  {ticket.subject || "-"}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getPriorityClass(
                      ticket.priority,
                    )}`}
                  >
                    {getPriorityLabel(ticket.priority)}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(
                      ticket.status_id,
                    )}`}
                  >
                    {getStatusLabel(ticket.status_id)}
                  </span>
                </td>
                {userRole === "admin" && (
                  <td className="py-3 px-4 text-slate-500">
                    {ticket.assigned_by || "-"}
                  </td>
                )}
                <td className="py-3 px-4 text-slate-400 text-sm">
                  {ticket.created_at
                    ? new Date(ticket.created_at).toLocaleDateString()
                    : "-"}
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => onSelectTicket(ticket)}
                    className="bg-blue-50 hover:bg-blue-100 text-[#0540F2] px-4 py-2 rounded-xl text-sm font-semibold transition"
                  >
                    Ver ticket
                  </button>
                </td>
              </tr>
            ))}

            {tickets.length === 0 && (
              <tr>
                <td colSpan={9} className="py-6 text-center text-[#0F41A6]/70">
                  No hay tickets registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="md:hidden space-y-4">
        {tickets.map((ticket) => (
          <div
            key={ticket.id}
            className="bg-white rounded-xl border border-[#618FCE]/20 p-4 text-[#0F41A6]"
          >
            <div className="flex justify-between items-start gap-3">
              <div>
                <p className="text-sm font-bold text-[#0540F2]">
                  {ticket.ticket_number || "Sin número"}
                </p>
                <h3 className="text-lg font-bold">
                  {ticket.company_name || ticket.client_name || "Sin cliente"}
                </h3>
              </div>

              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${getStatusClass(
                  ticket.status_id,
                )}`}
              >
                {getStatusLabel(ticket.status_id)}
              </span>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <p>
                <span className="font-semibold">Sistema:</span>{" "}
                {ticket.system_contpaqi || "-"}
              </p>
              <p>
                <span className="font-semibold">Asunto:</span>{" "}
                {ticket.subject || "-"}
              </p>
              <p>
                <span className="font-semibold">Prioridad:</span>{" "}
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ml-2 ${getPriorityClass(
                    ticket.priority,
                  )}`}
                >
                  {getPriorityLabel(ticket.priority)}
                </span>
              </p>
              <p>
                <span className="font-semibold">Asesor:</span>{" "}
                {ticket.assigned_by || "-"}
              </p>
              <p>
                <span className="font-semibold">Fecha:</span>{" "}
                {ticket.created_at
                  ? new Date(ticket.created_at).toLocaleDateString()
                  : "-"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectTicket(ticket)}
              className="mt-4 w-full bg-[#0540F2] hover:bg-[#0F41A6] text-white px-3 py-2 rounded-lg text-sm font-semibold transition"
            >
              Atender
            </button>
          </div>
        ))}

        {tickets.length === 0 && (
          <div className="bg-white rounded-xl border border-[#618FCE]/20 p-6 text-center text-[#0F41A6]/70">
            No hay tickets registrados.
          </div>
        )}
      </div>
    </div>
  );
}
