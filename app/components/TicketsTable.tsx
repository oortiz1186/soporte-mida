type Ticket = {
  id: string;
  client_name: string;
  system_contpaqi: string;
  priority: string;
  created_at: string;
};

type Props = {
  tickets: Ticket[];
};

export default function TicketsTable({ tickets }: Props) {
  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-6 mt-6 border border-[#618FCE]/20">
      <h2 className="text-xl font-bold text-[#0F41A6] mb-4">
        Tickets recientes
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full bg-white rounded-lg overflow-hidden">
          <thead className="bg-[#0540F2] text-white">
            <tr>
              <th className="text-left py-3 px-4">Cliente</th>
              <th className="text-left py-3 px-4">Sistema</th>
              <th className="text-left py-3 px-4">Prioridad</th>
              <th className="text-left py-3 px-4">Fecha</th>
            </tr>
          </thead>

          <tbody>
            {tickets.map((ticket, index) => (
              <tr
                key={ticket.id}
                className={`border-b text-[#0F41A6] ${
                  index % 2 === 0 ? "bg-white" : "bg-[#F2F2F2]"
                }`}
              >
                <td className="py-3 px-4 font-medium">
                  {ticket.client_name}
                </td>
                <td className="py-3 px-4">{ticket.system_contpaqi}</td>
                <td className="py-3 px-4">{ticket.priority}</td>
                <td className="py-3 px-4">
                  {new Date(ticket.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}

            {tickets.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="py-6 text-center text-[#0F41A6]/70"
                >
                  No hay tickets registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}