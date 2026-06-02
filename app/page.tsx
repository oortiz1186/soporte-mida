"use client";

import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import Navbar from "./components/Navbar";
import DashboardCards from "./components/DashboardCards";
import TicketsTable from "./components/TicketsTable";
import TicketToolbar from "./components/TicketToolbar";
import NewTicketForm from "./components/NewTicketForm";
import TicketDetailModal from "./components/TicketDetailModal";

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [advisor, setAdvisor] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [abiertos, setAbiertos] = useState(0);
  const [enProceso, setEnProceso] = useState(0);
  const [cerrados, setCerrados] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);

  async function cargarTickets() {
    setRefreshing(true);

    const { data: ticketsData, error } = await supabase
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error(error.message);
      setRefreshing(false);
      return;
    }

    const lista = ticketsData || [];

    setTickets(lista);
    setAbiertos(lista.filter((t) => t.status_id === 1).length);
    setEnProceso(lista.filter((t) => t.status_id === 2).length);
    setCerrados(lista.filter((t) => t.status_id === 3).length);

    setRefreshing(false);
  }

  useEffect(() => {
    async function validarSesion() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/login";
        return;
      }

      const { data, error } = await supabase
        .from("advisors")
        .select("*")
        .eq("email", user.email)
        .eq("active", true)
        .single();

      if (error || !data) {
        await supabase.auth.signOut();
        window.location.href = "/login";
        return;
      }

      setAdvisor(data);
      await cargarTickets();
      setLoading(false);
    }

    validarSesion();
  }, []);

  async function cerrarSesion() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F41A6] text-white">
        Cargando...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F41A6] text-white px-3 py-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <Navbar advisorName={advisor?.name} onLogout={cerrarSesion} />

        <DashboardCards
          abiertos={abiertos}
          enProceso={enProceso}
          cerrados={cerrados}
        />

        <TicketToolbar
          onNewTicket={() => setShowForm(true)}
          onRefresh={cargarTickets}
        />

        {refreshing && (
          <p className="text-sm text-white/80 mt-3">Actualizando tickets...</p>
        )}

        {showForm && (
          <NewTicketForm
            onClose={() => setShowForm(false)}
            onCreated={async () => {
              await cargarTickets();
              setShowForm(false);
            }}
            advisorName={advisor?.name}
            advisorUserId={advisor?.user_id}
          />
        )}

        <TicketsTable
          tickets={tickets}
          onSelectTicket={(ticket) => setSelectedTicket(ticket)}
        />
        {selectedTicket && (
          <TicketDetailModal
            ticket={selectedTicket}
            onClose={() => setSelectedTicket(null)}
            onUpdated={async () => {
              await cargarTickets();
              setSelectedTicket(null);
            }}
          />
        )}
      </div>
    </div>
  );
}
