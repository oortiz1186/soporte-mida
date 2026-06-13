"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Ticket = {
  id: string;
  status_id?: number | null;
  created_at?: string | null;
  opened_at?: string | null;
  closed_at?: string | null;
  open_duration_minutes?: number | null;
  hourly_rate?: number | null;
  estimated_cost?: number | null;
  has_charge?: boolean | null;
  charge_amount?: number | null;
};

type Props = {
  tickets: Ticket[];
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function getMinutes(ticket: Ticket) {
  if (ticket.status_id === 3 && ticket.open_duration_minutes) {
    return ticket.open_duration_minutes;
  }

  const start = ticket.opened_at || ticket.created_at;

  if (!start) return 0;

  const end =
    ticket.status_id === 3 && ticket.closed_at
      ? new Date(ticket.closed_at)
      : new Date();

  return Math.max(
    1,
    Math.round((end.getTime() - new Date(start).getTime()) / 60000),
  );
}

export default function FinancialStats({ tickets }: Props) {
  const [hourlyRate, setHourlyRate] = useState(0);

  useEffect(() => {
    async function loadHourlyRate() {
      const { data } = await supabase
        .from("system_settings")
        .select("hourly_rate")
        .limit(1)
        .maybeSingle();

      setHourlyRate(Number(data?.hourly_rate || 0));
    }

    loadHourlyRate();
  }, []);

  const now = new Date();

  const openTickets = tickets.filter((ticket) => ticket.status_id !== 3);

  const closedThisMonth = tickets.filter((ticket) => {
    if (ticket.status_id !== 3 || !ticket.closed_at) return false;

    const closedDate = new Date(ticket.closed_at);

    return (
      closedDate.getMonth() === now.getMonth() &&
      closedDate.getFullYear() === now.getFullYear()
    );
  });

  const estimatedOpenTotal = openTickets.reduce((sum, ticket) => {
    const minutes = getMinutes(ticket);
    const rate = Number(ticket.hourly_rate || hourlyRate || 0);

    return sum + (minutes / 60) * rate;
  }, 0);

  const generatedThisMonth = closedThisMonth.reduce((sum, ticket) => {
    const savedCost = Number(ticket.estimated_cost || 0);

    if (savedCost > 0) return sum + savedCost;

    const rate = Number(ticket.hourly_rate || hourlyRate || 0);
    return sum + (getMinutes(ticket) / 60) * rate;
  }, 0);

  const chargedTickets = tickets.filter((ticket) => ticket.has_charge).length;

  const noChargeTickets = tickets.filter(
    (ticket) => ticket.status_id === 3 && !ticket.has_charge,
  ).length;

  return (
    <div className="bg-white rounded-xl shadow p-5 border border-gray-200">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-[#0F41A6]">
          Dashboard financiero
        </h3>
        <p className="text-sm text-gray-500">
          Resumen económico estimado de los tickets cargados.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
          <p className="text-xs text-gray-500">Costo estimado abiertos</p>
          <p className="text-xl font-bold text-[#0F41A6]">
            {formatMoney(estimatedOpenTotal)}
          </p>
        </div>

        <div className="rounded-xl bg-green-50 border border-green-100 p-4">
          <p className="text-xs text-gray-500">Generado este mes</p>
          <p className="text-xl font-bold text-green-700">
            {formatMoney(generatedThisMonth)}
          </p>
        </div>

        <div className="rounded-xl bg-orange-50 border border-orange-100 p-4">
          <p className="text-xs text-gray-500">Tickets cobrados</p>
          <p className="text-xl font-bold text-orange-700">{chargedTickets}</p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
          <p className="text-xs text-gray-500">Tickets sin cobro</p>
          <p className="text-xl font-bold text-slate-700">{noChargeTickets}</p>
        </div>
      </div>
    </div>
  );
}