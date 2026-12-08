"use client";
import {adminFetch} from "@/app/lib/admin-fetch";

import { useEffect, useState } from "react";
import CatalogsManager from "../app/components/settings/CatalogsManager";
import SystemSettings from "../app/components/settings/SystemSettings";
import { supabase } from "./lib/supabase";
import Navbar from "./components/Navbar";
import { useIdleLogout } from "./hooks/useIdleLogout";
import ChangePasswordModal from "./components/ChangePasswordModal";
import DashboardCards from "./components/DashboardCards";
import TicketsTable from "./components/TicketsTable";
import TicketTimeStats from "./components/TicketTimeStats";
import type { Advisor } from "./types/advisor";
import FinancialStats from "./components/FinancialStats";
import TicketsFilters from "./components/TicketsFilters";
import NewTicketForm from "./components/NewTicketForm";
import DashboardSummary from "./components/DashboardSummary";
import TicketDetailModal from "./components/TicketDetailModal";
import PriorityStats from "./components/PriorityStats";
import AdvisorStats from "./components/AdvisorStats";
import ReportsDashboard from "./components/ReportsDashboard";
import ExportTicketsButton from "./components/ExportTicketsButton";
import RecentActivity from "./components/RecentActivity";
import AdvisorFormModal from "./components/AdvisorFormModal";
import DashboardLayout from "./components/dashboard/DashboardLayout";
import CredentialsModal from "./components/CredentialsModal";
import EditAdvisorModal from "./components/EditAdvisorModal";
import Toast from "./components/Toast";
import ConfirmDialog from "./components/ConfirmDialog";
import MyFollowups from "./components/followups/MyFollowups";
import FollowupSettings from "./components/followups/FollowupSettings";
import AdvisorsManager from "./components/AdvisorsManager";

type Ticket = {
  id: string;
  ticket_number?: string | null;
  company_name?: string | null;
  client_name?: string | null;
  contact_person?: string | null;
  system_contpaqi?: string | null;
  subject?: string | null;
  status_id?: number | null;
  priority?: string | null;
  user_id?: string | null;
  assigned_by?: string | null;
  created_at?: string | null;
};

type Activity = {
  id: number;
  activity_type: string;
  description?: string | null;
  advisor_name?: string | null;
  created_at?: string | null;
  ticket_number?: string | null;
};

export default function HomePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [catalogRefreshKey, setCatalogRefreshKey] = useState(0);
  const [settingsRefreshKey, setSettingsRefreshKey] = useState(0);
  const [showAdvisorModal, setShowAdvisorModal] = useState(false);
  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
  const [priorityFilter, setPriorityFilter] = useState("todas");
  const [advisorsList, setAdvisorsList] = useState<Advisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [systemIdentity, setSystemIdentity] = useState({
    systemName: "Soporte MIDA",
    companyName: "",
    logoUrl: "/logo-mida.svg",
    faviconUrl: "/favicon.ico",
  });
  const [advisor, setAdvisor] = useState<Advisor | null>(null);
  const [selectedAdvisor, setSelectedAdvisor] = useState<Advisor | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [abiertos, setAbiertos] = useState(0);
  const [enProceso, setEnProceso] = useState(0);
  const [cerrados, setCerrados] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sinAsesor, setSinAsesor] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const ticketsPerPage = 10;
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [ticketView, setTicketView] = useState("todos");
  const [advisorFilter, setAdvisorFilter] = useState("todos");
  const [totalTickets, setTotalTickets] = useState(0);
  const [urgentes, setUrgentes] = useState(0);
  const [altaPrioridad, setAltaPrioridad] = useState(0);
  const [ticketsHoy, setTicketsHoy] = useState(0);
  const [sessionTimeoutHours, setSessionTimeoutHours] = useState(8);
  const [bajaPrioridad, setBajaPrioridad] = useState(0);
  const [credentialsModal, setCredentialsModal] = useState<{
    name: string;
    email: string;
    tempPassword: string;
  } | null>(null);
  const [mediaPrioridad, setMediaPrioridad] = useState(0);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText: string;
    variant: "danger" | "primary";
    onConfirm: () => void;
  } | null>(null);
  const [advisorStats, setAdvisorStats] = useState<
    { name: string; total: number }[]
  >([]);

  useIdleLogout({
    timeoutHours: sessionTimeoutHours,
    warningMinutes: 5,
    onWarning: () => {
      showToast("Tu sesión se cerrará en 5 minutos por inactividad.", "info");
    },
  });

  async function cargarConfiguracionSistema() {
    const { data, error } = await supabase
      .from("system_settings")
      .select("session_timeout_hours")
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error(error.message);
      return;
    }

    if (data?.session_timeout_hours) {
      setSessionTimeoutHours(Number(data.session_timeout_hours));
    }
  }

  async function cargarIdentidadSistema() {
    const { data, error } = await supabase
      .from("system_settings")
      .select("system_name, company_name, logo_url, favicon_url")
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error(error.message);
      return;
    }

    setSystemIdentity({
      systemName: data?.system_name || "Soporte MIDA",
      companyName: data?.company_name || "",
      logoUrl: data?.logo_url || "/logo-mida.svg",
      faviconUrl: data?.favicon_url || "/favicon.ico",
    });
  }

  async function cargarTickets(currentAdvisor = advisor) {
    setRefreshing(true);

    let query = supabase
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (currentAdvisor?.role !== "admin") {
      if (!currentAdvisor?.user_id) {
        console.warn("No hay user_id del asesor para cargar tickets");
        setRefreshing(false);
        return;
      }

      query = query.eq("user_id", currentAdvisor.user_id);
    }

    const { data: ticketsData, error } = await query;

    if (error) {
      console.error(error.message);
      setRefreshing(false);
      return;
    }

    const lista = ticketsData || [];

    const grouped = lista.reduce((acc: any, ticket: any) => {
      const advisor = ticket.assigned_by || "Sin asignar";

      if (!acc[advisor]) {
        acc[advisor] = 0;
      }

      acc[advisor]++;

      return acc;
    }, {});

    const advisorData = Object.entries(grouped).map(([name, total]) => ({
      name,
      total: Number(total),
    }));

    setAdvisorStats(advisorData);

    const hoy = new Date().toDateString();

    setTickets(lista);
    setTotalTickets(lista.length);
    setAbiertos(lista.filter((t) => t.status_id === 1).length);
    setEnProceso(lista.filter((t) => t.status_id === 2).length);
    setCerrados(lista.filter((t) => t.status_id === 3).length);
    setUrgentes(lista.filter((t) => t.priority === "Urgente").length);
    setSinAsesor(
      lista.filter(
        (t) =>
          !t.user_id ||
          !t.assigned_by ||
          String(t.assigned_by).trim() === "" ||
          String(t.assigned_by).toLowerCase() === "sin asignar",
      ).length,
    );
    setAltaPrioridad(lista.filter((t) => t.priority === "Alta").length);
    setBajaPrioridad(lista.filter((t) => t.priority === "Baja").length);
    setMediaPrioridad(lista.filter((t) => t.priority === "Media").length);
    setTicketsHoy(
      lista.filter((t) =>
        t.created_at ? new Date(t.created_at).toDateString() === hoy : false,
      ).length,
    );

    setRefreshing(false);
  }

  async function cargarAsesores() {
    const { data, error } = await supabase
      .from("advisors")
      .select("id, user_id, name, email, role, active")
      .order("name", { ascending: true });

    if (error) {
      console.error(error.message);
      return;
    }

    setAdvisorsList(data || []);
  }

  function toggleAdvisorActive(advisor: Advisor) {
    const nuevoEstado = advisor.active === false ? true : false;

    setConfirmDialog({
      title: nuevoEstado ? "Activar asesor" : "Desactivar asesor",
      message: `¿Deseas ${nuevoEstado ? "activar" : "desactivar"} a ${advisor.name}?`,
      confirmText: nuevoEstado ? "Activar asesor" : "Desactivar asesor",
      variant: nuevoEstado ? "primary" : "danger",
      onConfirm: async () => {
        const response = await adminFetch("/api/advisors/active",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:advisor.id,active:nuevoEstado})});
        const error = !response.ok;

        if (error) {
          setConfirmDialog(null);
          showToast("No se pudo actualizar el estado del asesor.", "error");
          return;
        }

        setConfirmDialog(null);
        await cargarAsesores();

        showToast(
          nuevoEstado
            ? "Asesor activado correctamente."
            : "Asesor desactivado correctamente.",
          "success",
        );
      },
    });
  }

  async function updateAdvisor(advisor: Advisor) {
    const response = await adminFetch("/api/advisors/update", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: advisor.id,
        user_id: advisor.user_id,
        name: advisor.name,
        email: advisor.email,
        role: advisor.role,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      showToast(result.error || "No se pudo actualizar el asesor.", "error");
      return;
    }

    setSelectedAdvisor(null);

    await cargarAsesores();

    if (result.userCreated && result.tempPassword) {
      setCredentialsModal({
        name: advisor.name,
        email: result.email,
        tempPassword: result.tempPassword,
      });
    } else {
      showToast("Asesor actualizado correctamente.", "success");
    }
  }

  function resetAdvisorPassword(advisorToReset: Advisor) {
    setConfirmDialog({
      title: "Resetear contraseña",
      message: `¿Deseas resetear la contraseña de ${advisorToReset.name}? La contraseña anterior dejará de funcionar.`,
      confirmText: "Resetear contraseña",
      variant: "danger",
      onConfirm: async () => {
        const response = await adminFetch("/api/advisors/reset-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: advisorToReset.user_id,
            email: advisorToReset.email,
          }),
        });

        const result = await response.json();

        setConfirmDialog(null);

        if (!response.ok) {
          showToast(
            result.error || "No se pudo resetear la contraseña.",
            "error",
          );
          return;
        }

        setCredentialsModal({
          name: advisorToReset.name,
          email: advisorToReset.email ?? "",
          tempPassword: result.tempPassword,
        });
      },
    });
  }

  async function cargarActividadReciente() {
    const { data, error } = await supabase
      .from("ticket_activity")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      console.error(error.message);
      return;
    }

    setRecentActivities(data || []);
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
        .eq("user_id", user.id)
        .eq("active", true)
        .single();

      if (error || !data) {
        await supabase.auth.signOut();
        window.location.href = "/login";
        return;
      }

      setAdvisor(data);
      await cargarConfiguracionSistema();
      await cargarIdentidadSistema();
      await cargarTickets(data);
      await cargarActividadReciente();
      await cargarAsesores();
      setLoading(false);
    }

    validarSesion();
  }, []);

  useEffect(() => {
    if (!showForm) return;

    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowForm(false);
      }
    }

    document.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
    };
  }, [showForm]);

  async function cerrarSesion() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  function showToast(
    message: string,
    type: "success" | "error" | "info" = "success",
  ) {
    setToast({ message, type });

    setTimeout(() => {
      setToast(null);
    }, 3000);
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

    const matchesAdvisor =
      advisor?.role === "admin"
        ? advisorFilter === "todos" || ticket.assigned_by === advisorFilter
        : true;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPriority &&
      matchesOwner &&
      matchesAdvisor
    );
  });

  const totalPages = Math.ceil(filteredTickets.length / ticketsPerPage);

  const paginatedTickets = filteredTickets.slice(
    (currentPage - 1) * ticketsPerPage,
    currentPage * ticketsPerPage,
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F41A6] text-white">
        Cargando...
      </div>
    );
  }

  const topAdvisor =
    advisorStats.length > 0
      ? [...advisorStats].sort((a, b) => b.total - a.total)[0]
      : null;

  return (
    <DashboardLayout
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      userRole={advisor?.role ?? undefined}
      advisorName={advisor?.name}
      onLogout={cerrarSesion}
      systemName={systemIdentity.systemName}
      onChangePassword={() => setShowChangePasswordModal(true)}
      companyName={systemIdentity.companyName}
      logoUrl={systemIdentity.logoUrl}
    >
      <div className="text-[#0F41A6]">
        <div className="max-w-7xl mx-auto space-y-6">
          {activeSection === "my-followups" && <MyFollowups />}
          {activeSection === "followups" && advisor?.role === "admin" && <FollowupSettings />}
          {activeSection === "dashboard" && (
            <>
              <DashboardCards
                abiertos={abiertos}
                enProceso={enProceso}
                cerrados={cerrados}
                total={totalTickets}
                sinAsesor={sinAsesor}
                altaPrioridad={altaPrioridad}
                ticketsHoy={ticketsHoy}
                onFilterStatus={(status) => {
                  setStatusFilter(status);
                  setSearchTerm("");
                  setActiveSection("tickets");
                }}
                onFilterPriority={(priority) => {
                  setPriorityFilter(priority);
                  setSearchTerm("");
                  setActiveSection("tickets");
                }}
                onClearFilters={() => {
                  setSearchTerm("");
                  setStatusFilter("todos");
                  setPriorityFilter("todas");
                  setTicketView("todos");
                  setAdvisorFilter("todos");
                }}
              />
              <TicketTimeStats
                tickets={tickets}
                userRole={advisor?.role ?? undefined}
              />
              {advisor?.role === "admin" && (
                <FinancialStats tickets={tickets} />
              )}

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                  <RecentActivity activities={recentActivities} />
                </div>

                <DashboardSummary
                  totalTickets={totalTickets}
                  ticketsHoy={ticketsHoy}
                  abiertos={abiertos}
                  cerrados={cerrados}
                  altaPrioridad={altaPrioridad}
                  urgentes={urgentes}
                  topAdvisor={topAdvisor}
                />
              </div>

              {advisor?.role === "admin" && (
                <AdvisorStats advisors={advisorStats} />
              )}
            </>
          )}

          {activeSection === "tickets" && (
            <>
              <div className="bg-white rounded-xl shadow p-4 md:p-5 border border-gray-200">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#0F41A6]">
                      Tickets
                    </h2>

                    <p className="text-sm text-gray-500">
                      {filteredTickets.length} tickets encontrados
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => cargarTickets()}
                      className="px-3 py-2 rounded-lg border border-slate-200 text-slate-500 text-sm font-medium hover:bg-slate-50 transition"
                    >
                      Refrescar
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowForm(true)}
                      className="px-4 py-2 rounded-lg bg-[#0540F2] text-white font-semibold hover:bg-[#0F41A6] transition"
                    >
                      + Nuevo Ticket
                    </button>
                  </div>
                </div>
              </div>

              {refreshing && (
                <p className="text-sm text-[#0F41A6]/70">
                  Actualizando tickets...
                </p>
              )}

              {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                  <div
                    className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[95vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4 rounded-t-2xl">
                      <h2 className="text-xl font-bold text-[#0F41A6]">
                        Nuevo Ticket
                      </h2>

                      <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-800 hover:bg-gray-100 text-2xl font-bold transition"
                        aria-label="Cerrar modal"
                      >
                        ×
                      </button>
                    </div>

                    <div className="p-6">
                      <NewTicketForm
                        key={catalogRefreshKey}
                        onClose={() => setShowForm(false)}
                        onCreated={async () => {
                          await cargarTickets();
                          setShowForm(false);
                        }}
                        advisorName={advisor?.name}
                        advisorUserId={advisor?.user_id ?? undefined}
                        showToast={showToast}
                        advisorEmail={advisor?.email ?? undefined}
                        advisorRole={advisor?.role ?? undefined}
                        advisorsList={advisorsList}
                      />
                    </div>
                  </div>
                </div>
              )}

              <TicketsFilters
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                ticketView={ticketView}
                setTicketView={setTicketView}
                advisorFilter={advisorFilter}
                setAdvisorFilter={setAdvisorFilter}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                priorityFilter={priorityFilter}
                setPriorityFilter={setPriorityFilter}
                advisorsList={advisorsList}
                advisorRole={advisor?.role ?? undefined}
                ticketsCount={tickets.length}
                filteredTicketsCount={filteredTickets.length}
                filteredTickets={filteredTickets}
              />

              <TicketsTable
                tickets={paginatedTickets}
                onSelectTicket={(ticket) => setSelectedTicket(ticket)}
                userRole={advisor?.role ?? undefined}
              />
              {totalPages > 1 && (
                <div className="bg-white rounded-xl shadow p-4 border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p className="text-sm text-gray-500">
                    Página {currentPage} de {totalPages}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(prev - 1, 1))
                      }
                      className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition"
                    >
                      Anterior
                    </button>

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                      }
                      className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition"
                    >
                      Siguiente
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {activeSection === "reportes" && (
            <ReportsDashboard tickets={tickets} advisors={advisorsList} />
          )}

          {activeSection === "asesores" && (
            <AdvisorsManager
              advisors={advisorsList}
              onToggleActive={toggleAdvisorActive}
              onNewAdvisor={() => setShowAdvisorModal(true)}
              onEditAdvisor={(advisor) => setSelectedAdvisor(advisor)}
              onResetPassword={resetAdvisorPassword}
              userRole={advisor?.role ?? undefined}
            />
          )}

          {activeSection === "catalogos" && (
            <CatalogsManager
              showToast={showToast}
              hideHeader
              userRole={advisor?.role ?? undefined}
              onCatalogsUpdated={() => {
                setCatalogRefreshKey((current) => current + 1);
                setSettingsRefreshKey((current) => current + 1);
                cargarTickets(advisor);
              }}
            />
          )}

          {activeSection === "sistema" && (
            <SystemSettings
              key={settingsRefreshKey}
              showToast={showToast}
              onSessionTimeoutChange={setSessionTimeoutHours}
              onSettingsUpdated={async () => {
                await cargarIdentidadSistema();
                setSettingsRefreshKey((current) => current + 1);
              }}
            />
          )}

          {confirmDialog && (
            <ConfirmDialog
              title={confirmDialog.title}
              message={confirmDialog.message}
              confirmText={confirmDialog.confirmText}
              variant={confirmDialog.variant}
              onCancel={() => setConfirmDialog(null)}
              onConfirm={confirmDialog.onConfirm}
            />
          )}

          {showAdvisorModal && (
            <AdvisorFormModal
              onClose={() => setShowAdvisorModal(false)}
              onCreated={async (data) => {
                await cargarAsesores();
                setCredentialsModal(data);
              }}
              onError={(message) => showToast(message, "error")}
            />
          )}

          {credentialsModal && (
            <CredentialsModal
              name={credentialsModal.name}
              email={credentialsModal.email}
              tempPassword={credentialsModal.tempPassword}
              onClose={() => setCredentialsModal(null)}
            />
          )}

          {selectedAdvisor && (
            <EditAdvisorModal
              advisor={selectedAdvisor}
              onClose={() => setSelectedAdvisor(null)}
              onSave={updateAdvisor}
            />
          )}

          {selectedTicket && (
            <TicketDetailModal
              ticket={selectedTicket}
              advisorName={advisor?.name}
              advisorUserId={advisor?.user_id ?? undefined}
              advisorEmail={advisor?.email ?? undefined}
              advisorRole={advisor?.role ?? undefined}
              advisorsList={advisorsList}
              onClose={() => setSelectedTicket(null)}
              onUpdated={async () => {
                await cargarTickets();
              }}
              showToast={showToast}
            />
          )}
          {showChangePasswordModal && (
            <ChangePasswordModal
              onClose={() => setShowChangePasswordModal(false)}
              showToast={showToast}
            />
          )}
        </div>
      </div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </DashboardLayout>
  );
}
