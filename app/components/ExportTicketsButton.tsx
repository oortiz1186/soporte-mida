type Ticket = {
  ticket_number?: string | null;
  company_name?: string | null;
  client_name?: string | null;
  contact_person?: string | null;
  client_phone?: string | null;
  system_contpaqi?: string | null;
  subject?: string | null;
  description?: string | null;
  priority?: string | null;
  status_id?: number | null;
  assigned_by?: string | null;
  contact_channel?: string | null;
  created_at?: string | null;
  closed_at?: string | null;
};

type Props = {
  tickets: Ticket[];
};

function getStatusLabel(statusId?: number | null) {
  if (statusId === 1) return "Abierto";
  if (statusId === 2) return "En proceso";
  if (statusId === 3) return "Cerrado";
  return "Sin estatus";
}

function cleanCsvValue(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export default function ExportTicketsButton({ tickets }: Props) {
  function exportarCSV() {
    const headers = [
      "Folio",
      "Empresa",
      "Contacto",
      "Telefono",
      "Sistema",
      "Asunto",
      "Descripcion",
      "Prioridad",
      "Estatus",
      "Asesor",
      "Medio contacto",
      "Fecha creacion",
      "Fecha cierre",
    ];

    const rows = tickets.map((ticket) => [
      ticket.ticket_number,
      ticket.company_name || ticket.client_name,
      ticket.contact_person || ticket.client_name,
      ticket.client_phone,
      ticket.system_contpaqi,
      ticket.subject,
      ticket.description,
      ticket.priority,
      getStatusLabel(ticket.status_id),
      ticket.assigned_by,
      ticket.contact_channel,
      ticket.created_at
        ? new Date(ticket.created_at).toLocaleString()
        : "",
      ticket.closed_at
        ? new Date(ticket.closed_at).toLocaleString()
        : "",
    ]);

    const csvContent = [
      headers.map(cleanCsvValue).join(","),
      ...rows.map((row) => row.map(cleanCsvValue).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `tickets-mida-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={exportarCSV}
      disabled={tickets.length === 0}
      className="bg-white text-[#0F41A6] border border-[#618FCE]/40 hover:bg-[#F2F2F2] px-4 py-2 rounded-lg font-semibold transition disabled:opacity-50"
    >
      Exportar CSV
    </button>
  );
}