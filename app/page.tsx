"use client";

import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import Navbar from "./components/Navbar";
import DashboardCards from "./components/DashboardCards";
import TicketsTable from "./components/TicketsTable";
import NewTicketButton from "./components/NewTicketButton";

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [advisor, setAdvisor] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [abiertos, setAbiertos] = useState(0);
  const [enProceso, setEnProceso] = useState(0);
  const [cerrados, setCerrados] = useState(0);
  const [showForm, setShowForm] = useState(false);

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
      const { data: ticketsData } = await supabase
        .from("tickets")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);

      setTickets(ticketsData || []);
      setAbiertos((ticketsData || []).filter((t) => t.status_id === 1).length);

      setEnProceso((ticketsData || []).filter((t) => t.status_id === 2).length);

      setCerrados((ticketsData || []).filter((t) => t.status_id === 3).length);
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
    <div className="min-h-screen bg-[#0F41A6] text-white p-8">
      <div className="max-w-7xl mx-auto">
        <Navbar advisorName={advisor?.name} onLogout={cerrarSesion} />
        <DashboardCards
          abiertos={abiertos}
          enProceso={enProceso}
          cerrados={cerrados}
        />
        <NewTicketButton onClick={() => setShowForm(true)} />
        <TicketsTable tickets={tickets} />
      </div>
    </div>
  );
}
