"use client";

import { useMemo, useState } from "react";

type Ticket = {
  id: string;
  priority?: string | null;
  status_id?: number | null;
  advisor_name?: string | null;
  created_at?: string | null;
};

type Advisor = {
  id: string;
  name: string;
  active?: boolean | null;
};

type ReportsDashboardProps = {
  tickets: Ticket[];
  advisors?: Advisor[];
};

type DateFilter = "all" | "today" | "7days" | "30days";

export default function ReportsDashboard({
  tickets,
  advisors,
}: ReportsDashboardProps) {
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [advisorFilter, setAdvisorFilter] = useState<string>("all");

  const activeAdvisors = useMemo(() => {
    const advisorsList = Array.isArray(advisors) ? advisors : [];

    return advisorsList
      .filter((advisor) => advisor.active !== false)
      .map((advisor) => advisor.name)
      .filter(Boolean)
      .sort();
  }, [advisors]);

  const filteredTickets = useMemo(() => {
    let result = tickets;

    if (dateFilter !== "all") {
      const now = new Date();

      result = result.filter((ticket) => {
        if (!ticket.created_at) return false;

        const ticketDate = new Date(ticket.created_at);

        if (dateFilter === "today") {
          return ticketDate.toDateString() === now.toDateString();
        }

        const days =
          dateFilter === "7days" ? 7 : dateFilter === "30days" ? 30 : 0;

        const limitDate = new Date();
        limitDate.setDate(now.getDate() - days);

        return ticketDate >= limitDate;
      });
    }

    if (advisorFilter !== "all") {
      result = result.filter((ticket) => {
        const advisor = ticket.advisor_name || "Sin asesor";
        return advisor === advisorFilter;
      });
    }

    return result;
  }, [tickets, dateFilter, advisorFilter]);

  const total = filteredTickets.length;

  const abiertos = filteredTickets.filter((t) => t.status_id === 1).length;
  const enProceso = filteredTickets.filter((t) => t.status_id === 2).length;
  const cerrados = filteredTickets.filter((t) => t.status_id === 3).length;

  const baja = filteredTickets.filter((t) => t.priority === "Baja").length;
  const media = filteredTickets.filter((t) => t.priority === "Media").length;
  const alta = filteredTickets.filter((t) => t.priority === "Alta").length;
  const urgente = filteredTickets.filter(
    (t) => t.priority === "Urgente",
  ).length;

  const statusData = [
    { label: "Abiertos", value: abiertos },
    { label: "En proceso", value: enProceso },
    { label: "Cerrados", value: cerrados },
  ];

  const priorityData = [
    { label: "Baja", value: baja },
    { label: "Media", value: media },
    { label: "Alta", value: alta },
    { label: "Urgente", value: urgente },
  ];

  const advisorData = Object.values(
    filteredTickets.reduce<Record<string, { label: string; value: number }>>(
      (acc, ticket) => {
        const advisor = ticket.advisor_name || "Sin asesor";

        if (!acc[advisor]) {
          acc[advisor] = { label: advisor, value: 0 };
        }

        acc[advisor].value++;

        return acc;
      },
      {},
    ),
  );

  const exportToCSV = () => {
    const rows = [
      ["Métrica", "Cantidad"],
      ["Total", total],
      ["Abiertos", abiertos],
      ["En proceso", enProceso],
      ["Cerrados", cerrados],
      ["Urgentes", urgente],
      [],
      ["Prioridad", "Cantidad"],
      ["Baja", baja],
      ["Media", media],
      ["Alta", alta],
      ["Urgente", urgente],
      [],
      ["Asesor", "Tickets"],
      ...advisorData.map((item) => [item.label, item.value]),
    ];

    const csvContent = rows.map((row) => row.join(",")).join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "reporte-tickets-mida.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow p-5 border border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0F41A6]">Reportes</h2>

            <p className="text-sm text-gray-500">
              Resumen general del comportamiento de tickets.
            </p>
          </div>

          <div className="flex gap-3">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">Todos</option>
              <option value="today">Hoy</option>
              <option value="7days">Últimos 7 días</option>
              <option value="30days">Últimos 30 días</option>
            </select>

            <select
              value={advisorFilter}
              onChange={(e) => setAdvisorFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">Todos los asesores</option>

              {activeAdvisors.map((advisor) => (
                <option key={advisor} value={advisor}>
                  {advisor}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={exportToCSV}
              className="bg-[#0540F2] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#0F41A6]"
            >
              Exportar CSV
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <ReportCard title="Total" value={total} />
        <ReportCard title="Abiertos" value={abiertos} />
        <ReportCard title="En proceso" value={enProceso} />
        <ReportCard title="Cerrados" value={cerrados} />
        <ReportCard title="Urgentes" value={urgente} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ReportBarChart
          title="Tickets por estatus"
          data={statusData}
          total={total}
        />

        <ReportBarChart
          title="Tickets por prioridad"
          data={priorityData}
          total={total}
        />
      </div>

      <ReportBarChart
        title="Tickets por asesor"
        data={advisorData}
        total={total}
      />
    </div>
  );
}

function ReportCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="bg-white rounded-xl shadow p-5 border border-gray-200">
      <p className="text-sm font-semibold text-gray-500">{title}</p>

      <p className="text-3xl font-bold text-[#0540F2] mt-2">{value}</p>
    </div>
  );
}

function ReportBarChart({
  title,
  data,
  total,
}: {
  title: string;
  data: { label: string; value: number }[];
  total: number;
}) {
  return (
    <div className="bg-white rounded-xl shadow p-5 border border-gray-200">
      <h3 className="text-lg font-bold text-[#0F41A6] mb-5">{title}</h3>

      <div className="space-y-4">
        {data.length === 0 && (
          <p className="text-sm text-gray-500">
            No hay información para mostrar.
          </p>
        )}

        {data.map((item) => {
          const percent =
            total > 0 ? Math.round((item.value / total) * 100) : 0;

          return (
            <div key={item.label}>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-semibold text-gray-600">
                  {item.label}
                </span>

                <span className="text-gray-500">
                  {item.value} ({percent}%)
                </span>
              </div>

              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0540F2] rounded-full transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
