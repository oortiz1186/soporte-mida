"use client";

import { useMemo, useState } from "react";
import * as XLSX from "xlsx";

type Ticket = {
  id: string;
  priority?: string | null;
  status_id?: number | null;
  assigned_by?: string | null;
  created_at?: string | null;
  company_name?: string | null;
  subject?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  duration?: string | null;
  closed_at?: string | null;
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
        const advisor = ticket.assigned_by || "Sin asignar";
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
        const advisor = ticket.assigned_by || "Sin asignar";

        if (!acc[advisor]) {
          acc[advisor] = { label: advisor, value: 0 };
        }

        acc[advisor].value++;

        return acc;
      },
      {},
    ),
  );

  const topClientsData = Object.values(
    filteredTickets.reduce<Record<string, { label: string; value: number }>>(
      (acc, ticket) => {
        const client = ticket.company_name || "Sin empresa";

        if (!acc[client]) {
          acc[client] = { label: client, value: 0 };
        }

        acc[client].value++;

        return acc;
      },
      {},
    ),
  ).sort((a, b) => b.value - a.value);

  const advisorRankingData = Object.values(
    filteredTickets.reduce<
      Record<
        string,
        {
          advisor: string;
          total: number;
          abiertos: number;
          enProceso: number;
          cerrados: number;
        }
      >
    >((acc, ticket) => {
      const advisor = ticket.assigned_by || "Sin asignar";

      if (!acc[advisor]) {
        acc[advisor] = {
          advisor,
          total: 0,
          abiertos: 0,
          enProceso: 0,
          cerrados: 0,
        };
      }

      acc[advisor].total++;

      if (ticket.status_id === 1) acc[advisor].abiertos++;
      if (ticket.status_id === 2) acc[advisor].enProceso++;
      if (ticket.status_id === 3) acc[advisor].cerrados++;

      return acc;
    }, {}),
  ).sort((a, b) => b.total - a.total);

  const topAdvisor = advisorRankingData[0];

  const topClient = topClientsData[0];

  const today = new Date().toDateString();

  const abiertosHoy = filteredTickets.filter((ticket) => {
    if (!ticket.created_at) return false;

    const ticketDate = new Date(ticket.created_at).toDateString();

    return ticketDate === today && ticket.status_id === 1;
  }).length;

  const cerradosHoy = filteredTickets.filter((ticket) => {
    if (!ticket.created_at) return false;

    const ticketDate = new Date(ticket.created_at).toDateString();

    return ticketDate === today && ticket.status_id === 3;
  }).length;

  const resolvedTickets = filteredTickets.filter((ticket) => {
    if (ticket.duration) return true;

    return Boolean(ticket.start_time && ticket.end_time);
  });

  const durationsInMinutes = resolvedTickets
    .map((ticket) => {
      if (ticket.duration) {
        const parts = ticket.duration.split(":");

        if (parts.length === 3) {
          const hours = Number(parts[0]);
          const minutes = Number(parts[1]);
          const seconds = Number(parts[2]);

          return Math.round(hours * 60 + minutes + seconds / 60);
        }
      }

      if (ticket.start_time && ticket.end_time) {
        const start = new Date(ticket.start_time).getTime();
        const end = new Date(ticket.end_time).getTime();

        return Math.round((end - start) / 60000);
      }

      return 0;
    })
    .filter((duration) => duration > 0);

  const averageResolutionMinutes =
    durationsInMinutes.length > 0
      ? Math.round(
          durationsInMinutes.reduce((sum, duration) => sum + duration, 0) /
            durationsInMinutes.length,
        )
      : 0;

  const fastestResolution =
    durationsInMinutes.length > 0 ? Math.min(...durationsInMinutes) : 0;

  const slowestResolution =
    durationsInMinutes.length > 0 ? Math.max(...durationsInMinutes) : 0;

  const formatMinutes = (minutes: number) => {
    if (minutes <= 0) return "Sin datos";

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    if (hours === 0) return `${mins} min`;

    return `${hours} h ${mins} min`;
  };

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

  const exportToExcel = () => {
    const resumenData = [
      ["Métrica", "Valor"],
      ["Total", total],
      ["Abiertos", abiertos],
      ["En proceso", enProceso],
      ["Cerrados", cerrados],
      ["Urgentes", urgente],
      [
        "Asesor top",
        topAdvisor
          ? `${topAdvisor.advisor} (${topAdvisor.total})`
          : "Sin datos",
      ],
      [
        "Cliente top",
        topClient ? `${topClient.label} (${topClient.value})` : "Sin datos",
      ],
      ["Tiempo promedio", formatMinutes(averageResolutionMinutes)],
      ["Atención más rápida", formatMinutes(fastestResolution)],
      ["Atención más lenta", formatMinutes(slowestResolution)],
    ];

    const ticketsData = filteredTickets.map((ticket) => ({
      Ticket: ticket.id,
      Empresa: ticket.company_name || "",
      Asunto: ticket.subject || "",
      Prioridad: ticket.priority || "",
      Estatus:
        ticket.status_id === 1
          ? "Abierto"
          : ticket.status_id === 2
            ? "En proceso"
            : ticket.status_id === 3
              ? "Cerrado"
              : "",
      Asesor: ticket.assigned_by || "Sin asignar",
      Fecha: ticket.created_at
        ? new Date(ticket.created_at).toLocaleDateString()
        : "",
    }));

    const rankingAsesoresData = advisorRankingData.map((advisor) => ({
      Asesor: advisor.advisor,
      Total: advisor.total,
      Abiertos: advisor.abiertos,
      "En proceso": advisor.enProceso,
      Cerrados: advisor.cerrados,
    }));

    const topClientesData = topClientsData.map((client, index) => ({
      Lugar: index + 1,
      Cliente: client.label,
      Tickets: client.value,
    }));

    const workbook = XLSX.utils.book_new();

    const resumenSheet = XLSX.utils.aoa_to_sheet(resumenData);
    const ticketsSheet = XLSX.utils.json_to_sheet(ticketsData);
    const rankingSheet = XLSX.utils.json_to_sheet(rankingAsesoresData);
    const clientesSheet = XLSX.utils.json_to_sheet(topClientesData);

    XLSX.utils.book_append_sheet(workbook, resumenSheet, "Resumen");
    XLSX.utils.book_append_sheet(workbook, ticketsSheet, "Tickets");
    XLSX.utils.book_append_sheet(workbook, rankingSheet, "Ranking asesores");
    XLSX.utils.book_append_sheet(workbook, clientesSheet, "Top clientes");

    XLSX.writeFile(workbook, "reporte-mida.xlsx");
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0F41A6]">Reportes</h2>

            <p className="text-sm text-gray-500">
              Resumen general del comportamiento de tickets.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex gap-3 w-full md:w-auto">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              className="w-full border border-slate-200 rounded-xl px-3 py-3 text-sm text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
            >
              <option value="all">Todos</option>
              <option value="today">Hoy</option>
              <option value="7days">Últimos 7 días</option>
              <option value="30days">Últimos 30 días</option>
            </select>

            <select
              value={advisorFilter}
              onChange={(e) => setAdvisorFilter(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-3 text-sm text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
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
              onClick={exportToExcel}
              className="w-full sm:col-span-2 lg:col-span-1 lg:w-auto bg-[#0540F2] text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-[#0F41A6] whitespace-nowrap transition"
            >
              Exportar Excel
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <ReportCard title="Abiertos" value={abiertos} />
        <ReportCard title="En proceso" value={enProceso} />
        <ReportCard title="Cerrados" value={cerrados} />
        <ReportCard title="Urgentes" value={urgente} />
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 border border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
          <div>
            <h3 className="text-lg font-bold text-[#0F41A6]">
              Indicadores operativos
            </h3>
            <p className="text-sm text-slate-500">
              Métricas clave del periodo seleccionado.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Asesor top</p>
            <p className="text-lg font-bold text-slate-900 mt-1 truncate">
              {topAdvisor ? topAdvisor.advisor : "Sin datos"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {topAdvisor ? `${topAdvisor.total} tickets` : "Sin tickets"}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Cliente top</p>
            <p className="text-lg font-bold text-slate-900 mt-1 truncate">
              {topClient ? topClient.label : "Sin datos"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {topClient ? `${topClient.value} tickets` : "Sin tickets"}
            </p>
          </div>

          <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
            <p className="text-xs text-blue-700">Abiertos hoy</p>
            <p className="text-2xl font-bold text-blue-900 mt-1">
              {abiertosHoy}
            </p>
            <p className="text-xs text-blue-700/70 mt-1">
              Tickets abiertos hoy
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4">
            <p className="text-xs text-emerald-700">Cerrados hoy</p>
            <p className="text-2xl font-bold text-emerald-900 mt-1">
              {cerradosHoy}
            </p>
            <p className="text-xs text-emerald-700/70 mt-1">
              Tickets cerrados hoy
            </p>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 border border-slate-200">
        <div className="mb-5">
          <h3 className="text-lg font-bold text-[#0F41A6]">
            Tiempos de atención
          </h3>
          <p className="text-sm text-slate-500">
            Rendimiento general de resolución.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Tiempo promedio</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {formatMinutes(averageResolutionMinutes)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Promedio de resolución
            </p>
          </div>

          <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
            <p className="text-xs text-blue-700">Atención más rápida</p>
            <p className="text-2xl font-bold text-blue-900 mt-1">
              {formatMinutes(fastestResolution)}
            </p>
            <p className="text-xs text-blue-700/70 mt-1">
              Ticket resuelto más rápido
            </p>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-100 p-4">
            <p className="text-xs text-amber-700">Atención más lenta</p>
            <p className="text-2xl font-bold text-amber-900 mt-1">
              {formatMinutes(slowestResolution)}
            </p>
            <p className="text-xs text-amber-700/70 mt-1">
              Ticket con mayor duración
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusSummary
          abiertos={abiertos}
          enProceso={enProceso}
          cerrados={cerrados}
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

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <TopClientsTable data={topClientsData.slice(0, 10)} />
        <AdvisorRankingTable data={advisorRankingData} />
      </div>
    </div>
  );
}

function ReportCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-4 border border-slate-200">
      <p className="text-sm font-semibold text-gray-500">{title}</p>

      <p className="text-3xl font-bold text-[#0540F2] mt-2">{value}</p>
    </div>
  );
}

function ExecutiveCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string | number;
  description: string;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-4 border border-slate-200">
      <p className="text-sm font-semibold text-gray-500">{title}</p>

      <p className="text-2xl font-bold text-[#0F41A6] mt-2 truncate">{value}</p>

      <p className="text-xs text-gray-500 mt-2">{description}</p>
    </div>
  );
}
function StatusSummary({
  abiertos,
  enProceso,
  cerrados,
  total,
}: {
  abiertos: number;
  enProceso: number;
  cerrados: number;
  total: number;
}) {
  const abiertosPercent = total > 0 ? Math.round((abiertos / total) * 100) : 0;
  const enProcesoPercent =
    total > 0 ? Math.round((enProceso / total) * 100) : 0;
  const cerradosPercent = total > 0 ? Math.round((cerrados / total) * 100) : 0;

  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 border border-slate-200">
      <h3 className="text-lg font-bold text-[#0F41A6] mb-1">
        Estado operativo
      </h3>

      <p className="text-sm text-slate-500 mb-5">
        Distribución actual de tickets por estatus.
      </p>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="font-semibold text-blue-700">Abiertos</span>
            <span className="text-slate-500">
              {abiertos} ({abiertosPercent}%)
            </span>
          </div>

          <div className="h-3 bg-blue-50 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${abiertosPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="font-semibold text-amber-700">En proceso</span>
            <span className="text-slate-500">
              {enProceso} ({enProcesoPercent}%)
            </span>
          </div>

          <div className="h-3 bg-amber-50 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all"
              style={{ width: `${enProcesoPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="font-semibold text-emerald-700">Cerrados</span>
            <span className="text-slate-500">
              {cerrados} ({cerradosPercent}%)
            </span>
          </div>

          <div className="h-3 bg-emerald-50 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${cerradosPercent}%` }}
            />
          </div>
        </div>
      </div>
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

function TopClientsTable({
  data,
}: {
  data: { label: string; value: number }[];
}) {
  return (
    <div className="bg-white rounded-xl shadow p-5 border border-gray-200">
      <h3 className="text-lg font-bold text-[#0F41A6] mb-2">Top 10 clientes</h3>

      <p className="text-sm text-slate-500 mb-5">
        Clientes con mayor volumen de tickets.
      </p>

      {data.length === 0 ? (
        <p className="text-sm text-gray-500">
          No hay información para mostrar.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left">
                <th className="py-2 text-gray-600">#</th>
                <th className="py-2 text-gray-600">Cliente</th>
                <th className="py-2 text-gray-600 text-right">Tickets</th>
              </tr>
            </thead>

            <tbody>
              {data.map((client, index) => (
                <tr
                  key={client.label}
                  className="border-b border-gray-100 last:border-0"
                >
                  <td className="py-3 text-gray-500">{index + 1}</td>

                  <td className="py-3 font-semibold text-gray-700">
                    {client.label}
                  </td>

                  <td className="py-3 text-right font-bold text-[#0540F2]">
                    {client.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AdvisorRankingTable({
  data,
}: {
  data: {
    advisor: string;
    total: number;
    abiertos: number;
    enProceso: number;
    cerrados: number;
  }[];
}) {
  return (
    <div className="bg-white rounded-xl shadow p-5 border border-gray-200">
      <h3 className="text-lg font-bold text-[#0F41A6] mb-2">
        Ranking de asesores
      </h3>

      <p className="text-sm text-slate-500 mb-5">
        Distribución de carga y desempeño.
      </p>

      {data.length === 0 ? (
        <p className="text-sm text-gray-500">
          No hay información para mostrar.
        </p>
      ) : (
        <>
          {/* Vista móvil */}
          <div className="md:hidden space-y-3">
            {data.map((item) => (
              <div
                key={item.advisor}
                className="rounded-xl border border-gray-200 p-4"
              >
                <div className="flex justify-between gap-3">
                  <p className="font-bold text-[#0F41A6]">{item.advisor}</p>

                  <span className="text-sm font-bold text-[#0540F2]">
                    {item.total} tickets
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                  <div className="rounded-lg bg-gray-50 p-2">
                    <p className="text-xs text-gray-500">Abiertos</p>
                    <p className="font-bold text-gray-700">{item.abiertos}</p>
                  </div>

                  <div className="rounded-lg bg-gray-50 p-2">
                    <p className="text-xs text-gray-500">En proceso</p>
                    <p className="font-bold text-gray-700">{item.enProceso}</p>
                  </div>

                  <div className="rounded-lg bg-gray-50 p-2">
                    <p className="text-xs text-gray-500">Cerrados</p>
                    <p className="font-bold text-gray-700">{item.cerrados}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Vista escritorio */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="py-2 text-left">Asesor</th>
                  <th className="py-2 text-right">Total</th>
                  <th className="py-2 text-right">Abiertos</th>
                  <th className="py-2 text-right">En Proceso</th>
                  <th className="py-2 text-right">Cerrados</th>
                </tr>
              </thead>

              <tbody>
                {data.map((item) => (
                  <tr
                    key={item.advisor}
                    className="border-b border-gray-100 last:border-0"
                  >
                    <td className="py-3 font-semibold text-gray-700">
                      {item.advisor}
                    </td>

                    <td className="py-3 text-right font-bold text-[#0540F2]">
                      {item.total}
                    </td>

                    <td className="py-3 text-right text-gray-700">
                      {item.abiertos}
                    </td>

                    <td className="py-3 text-right text-gray-700">
                      {item.enProceso}
                    </td>

                    <td className="py-3 text-right text-gray-700">
                      {item.cerrados}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
