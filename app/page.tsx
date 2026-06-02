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
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [priorityFilter, setPriorityFilter] = useState("todas");
  const [loading, setLoading] = useState(true);
  const [advisor, setAdvisor] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [abiertos, setAbiertos] = useState(0);
  const [enProceso, setEnProceso] = useState(0);
  const [cerrados, setCerrados] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketView, setTicketView] = useState("todos");
  const [totalTickets, setTotalTickets] = useState(0);
  const [urgentes, setUrgentes] = useState(0);
  const [altaPrioridad, setAltaPrioridad] = useState(0);
  const [ticketsHoy, setTicketsHoy] = useState(0);

  async function cargarTickets(currentAdvisor = advisor) {
    setRefreshing(true);

    let query = supabase
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (currentAdvisor?.role !== "admin") {
      query = query.eq("user_id", currentAdvisor?.user_id);
    }

    console.log("ROL:", currentAdvisor?.role);
    console.log("USER_ID:", currentAdvisor?.user_id);
    const { data: ticketsData, error } = await query;

    if (error) {
      console.error(error.message);
      setRefreshing(false);
      return;
    }

    const lista = ticketsData || [];
    console.log("TICKETS CARGADOS:", lista.length);
    console.log(lista);

    const hoy = new Date().toDateString();

    setTickets(lista);
    setTotalTickets(lista.length);
    setAbiertos(lista.filter((t) => t.status_id === 1).length);
    setEnProceso(lista.filter((t) => t.status_id === 2).length);
    setCerrados(lista.filter((t) => t.status_id === 3).length);
    setUrgentes(lista.filter((t) => t.priority === "Urgente").length);
    setAltaPrioridad(lista.filter((t) => t.priority === "Alta").length);
    setTicketsHoy(
      lista.filter((t) =>
        t.created_at ? new Date(t.created_at).toDateString() === hoy : false,
      ).length,
    );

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
      console.log("ASESOR ACTUAL:", data);
      await cargarTickets(data);
      setLoading(false);
    }

    validarSesion();
  }, []);

  async function cerrarSesion() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  const filteredTickets = tickets.filter((ticket) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      ticket.ticket_number?.toLowerCase().includes(search) ||
      ticket.company_name?.toLowerCase().includes(search) ||
      ticket.client_name?.toLowerCase().includes(search) ||
      ticket.contact_person?.toLowerCase().includes(search) ||
      ticket.system_contpaqi?.toLowerCase().includes(search) ||
      ticket.subject?.toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "todos" || String(ticket.status_id) === statusFilter;

    const matchesPriority =
      priorityFilter === "todas" || ticket.priority === priorityFilter;

    const matchesOwner =
      advisor?.role === "admin"
        ? ticketView === "todos" || ticket.user_id === advisor?.user_id
        : ticket.user_id === advisor?.user_id;

    return matchesSearch && matchesStatus && matchesPriority && matchesOwner;
  });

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
          total={totalTickets}
          urgentes={urgentes}
          altaPrioridad={altaPrioridad}
          ticketsHoy={ticketsHoy}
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

        <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-4 md:p-6 mt-6 border border-[#618FCE]/20">
          <h2 className="text-lg font-bold text-[#0F41A6] mb-4">
            Buscar y filtrar tickets
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              placeholder="Buscar por folio, empresa, contacto, sistema o asunto"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
            />

            {advisor?.role === "admin" && (
              <select
                value={ticketView}
                onChange={(e) => setTicketView(e.target.value)}
                className="w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
              >
                <option value="todos">Todos los tickets</option>
                <option value="mios">Mis tickets</option>
              </select>
            )}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
            >
              <option value="todos">Todos los estatus</option>
              <option value="1">Abiertos</option>
              <option value="2">En proceso</option>
              <option value="3">Cerrados</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
            >
              <option value="todas">Todas las prioridades</option>
              <option value="Baja">Baja</option>
              <option value="Media">Media</option>
              <option value="Alta">Alta</option>
              <option value="Urgente">Urgente</option>
            </select>
          </div>

          <p className="text-sm text-[#0F41A6]/70 mt-4">
            Mostrando {filteredTickets.length} de {tickets.length} tickets.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setStatusFilter("todos");
              setPriorityFilter("todas");
              setTicketView("todos");
            }}
            className="mt-4 bg-white text-[#0F41A6] border border-[#618FCE]/40 hover:bg-[#F2F2F2] px-4 py-2 rounded-lg font-semibold transition"
          >
            Limpiar filtros
          </button>
        </div>

        <TicketsTable
          tickets={filteredTickets}
          onSelectTicket={(ticket) => setSelectedTicket(ticket)}
        />
        {selectedTicket && (
          <TicketDetailModal
            ticket={selectedTicket}
            advisorName={advisor?.name}
            advisorUserId={advisor?.user_id}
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
