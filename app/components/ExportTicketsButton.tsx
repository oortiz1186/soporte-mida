import * as XLSX from "xlsx";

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

function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleString() : "";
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
      formatDate(ticket.created_at),
      formatDate(ticket.closed_at),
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
    link.download = `tickets-mida-${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  function exportarExcel() {
    const data = tickets.map((ticket) => ({
      Folio: ticket.ticket_number || "",
      Empresa: ticket.company_name || ticket.client_name || "",
      Contacto: ticket.contact_person || ticket.client_name || "",
      Telefono: ticket.client_phone || "",
      Sistema: ticket.system_contpaqi || "",
      Asunto: ticket.subject || "",
      Descripcion: ticket.description || "",
      Prioridad: ticket.priority || "",
      Estatus: getStatusLabel(ticket.status_id),
      Asesor: ticket.assigned_by || "",
      "Medio contacto": ticket.contact_channel || "",
      "Fecha creacion": formatDate(ticket.created_at),
      "Fecha cierre": formatDate(ticket.closed_at),
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);

    worksheet["!cols"] = [
      { wch: 18 },
      { wch: 25 },
      { wch: 25 },
      { wch: 16 },
      { wch: 20 },
      { wch: 30 },
      { wch: 45 },
      { wch: 15 },
      { wch: 15 },
      { wch: 22 },
      { wch: 20 },
      { wch: 22 },
      { wch: 22 },
    ];

    XLSX.utils.book_append_sheet(workbook, worksheet, "Tickets");

    XLSX.writeFile(
      workbook,
      `tickets-mida-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  }

  return (
    <div className="flex gap-3 flex-wrap">
      

      <button
        type="button"
        onClick={exportarExcel}
        disabled={tickets.length === 0}
        className="bg-white text-[#0F41A6] border border-slate-200 hover:bg-slate-50 px-3 py-2 rounded-xl text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Exportar
      </button>
    </div>
  );
}