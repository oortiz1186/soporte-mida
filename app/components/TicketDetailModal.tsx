"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import TicketAttachments from "./TicketAttachments";
import Toast from "../components/Toast";

type Ticket = {
  id: string;
  ticket_number?: string | null;
  company_name?: string | null;
  client_name?: string | null;
  client_phone?: string | null;
  client_email?: string | null;
  contact_person?: string | null;
  system_contpaqi?: string | null;
  subject?: string | null;
  description?: string | null;
  cause?: string | null;
  solution?: string | null;
  observations?: string | null;
  priority?: string | null;
  status_id?: number | null;
  assigned_by?: string | null;
  contact_channel?: string | null;
  created_at?: string | null;
  user_id?: string | null;
};

type TicketComment = {
  id: number;
  content: string;
  is_internal?: boolean | null;
  advisor_name?: string | null;
  created_at?: string | null;
};

type TicketActivity = {
  id: number;
  activity_type: string;
  description?: string | null;
  advisor_name?: string | null;
  created_at?: string | null;
};

type Props = {
  ticket: Ticket;
  advisorName?: string;
  advisorUserId?: string;
  onClose: () => void;
  onUpdated: () => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  advisorEmail?: string;
  advisorRole?: string;
  advisorsList?: {
    id: string;
    user_id?: string | null;
    name: string;
    email?: string | null;
    active?: boolean | null;
  }[];
};

export default function TicketDetailModal({
  ticket,
  advisorName,
  advisorUserId,
  onClose,
  onUpdated,
  showToast,
  advisorEmail,
  advisorRole,
  advisorsList = [],
}: Props) {
  const [cause, setCause] = useState(ticket.cause || "");
  const [solution, setSolution] = useState(ticket.solution || "");
  const [observations, setObservations] = useState(ticket.observations || "");
  const [statusId, setStatusId] = useState(ticket.status_id || 1);
  const [saving, setSaving] = useState(false);
  const [assignedUserId, setAssignedUserId] = useState(ticket.user_id || "");
  const [assignedAdvisorName, setAssignedAdvisorName] = useState(
    ticket.assigned_by || "",
  );
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [savingComment, setSavingComment] = useState(false);
  const [activities, setActivities] = useState<TicketActivity[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(false);

  useEffect(() => {
    window.history.pushState({ modal: true }, "", window.location.href);

    const handlePopState = () => {
      onClose();
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [onClose]);

  async function guardarCambios() {
    setSaving(true);

    const selectedAdvisor =
      advisorRole === "admin"
        ? advisorsList.find((item) => item.user_id === assignedUserId)
        : null;

    const finalUserId =
      advisorRole === "admin"
        ? selectedAdvisor?.user_id || null
        : ticket.user_id || null;

    const finalAdvisorName =
      advisorRole === "admin"
        ? selectedAdvisor?.name || null
        : ticket.assigned_by || null;

    const { error } = await supabase
      .from("tickets")
      .update({
        cause: cause.trim() || null,
        solution: solution.trim() || null,
        observations: observations.trim() || null,
        status_id: statusId,
        user_id: finalUserId,
        assigned_by: finalAdvisorName,
        closed_at: statusId === 3 ? new Date().toISOString() : null,
        end_time: statusId === 3 ? new Date().toTimeString().slice(0, 8) : null,
        duration:
          statusId === 3 && ticket.created_at
            ? Math.max(
                1,
                Math.round(
                  (new Date().getTime() -
                    new Date(ticket.created_at).getTime()) /
                    60000,
                ),
              )
            : null,
      })
      .eq("id", ticket.id);

    setSaving(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    if (ticket.status_id !== statusId) {
      const statusLabels: Record<number, string> = {
        1: "Abierto",
        2: "En proceso",
        3: "Cerrado",
      };

      await supabase.from("ticket_activity").insert([
        {
          ticket_id: ticket.id,
          ticket_number: ticket.ticket_number || null,
          activity_type: "status_changed",
          description: `Estatus cambiado de ${
            statusLabels[ticket.status_id || 1]
          } a ${statusLabels[statusId]}`,
          advisor_name: advisorName || null,
          user_id: advisorUserId || null,
        },
      ]);
      if (ticket.client_email) {
        await fetch("/api/tickets/send-email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: "status",
            email: ticket.client_email,
            ticketNumber: ticket.ticket_number || ticket.id,
            companyName: ticket.company_name || "",
            contactName:
              ticket.contact_person || ticket.client_name || "cliente",
            subject: ticket.subject || "",
            previousStatus: statusLabels[ticket.status_id || 1],
            newStatus: statusLabels[statusId],
            advisorName: advisorName || "Asesor MIDA",
            advisorEmail: advisorEmail || "",
          }),
        });
      }
    }

    if (
      advisorRole === "admin" &&
      (ticket.user_id !== finalUserId ||
        ticket.assigned_by !== finalAdvisorName)
    ) {
      await supabase.from("ticket_activity").insert([
        {
          ticket_id: ticket.id,
          ticket_number: ticket.ticket_number || null,
          activity_type: "ticket_reassigned",
          description: `Ticket reasignado de ${
            ticket.assigned_by || "Sin asignar"
          } a ${finalAdvisorName || "Sin asignar"}`,
          advisor_name: advisorName || null,
          user_id: advisorUserId || null,
        },
      ]);
    }

    onUpdated();
    onClose();
  }

  async function cerrarTicket() {
    setSaving(true);

    const now = new Date();

    const endTime = now.toTimeString().slice(0, 8);

    let durationMinutes: number | null = null;

    if (ticket.created_at) {
      const startDate = new Date(ticket.created_at);
      durationMinutes = Math.max(
        1,
        Math.round((now.getTime() - startDate.getTime()) / 60000),
      );
    }

    const { error } = await supabase
      .from("tickets")
      .update({
        cause: cause.trim() || null,
        solution: solution.trim() || null,
        observations: observations.trim() || null,
        status_id: 3,
        end_time: endTime,
        duration: durationMinutes,
        closed_at: now.toISOString(),
      })
      .eq("id", ticket.id);

    setSaving(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    await supabase.from("ticket_activity").insert([
      {
        ticket_id: ticket.id,
        ticket_number: ticket.ticket_number || null,
        activity_type: "ticket_closed",
        description: "Ticket cerrado",
        advisor_name: advisorName || null,
        user_id: advisorUserId || null,
      },
    ]);

    if (ticket.client_email) {
      await fetch("/api/tickets/send-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "closed",
          email: ticket.client_email,
          ticketNumber: ticket.ticket_number || ticket.id,
          companyName: ticket.company_name || "",
          contactName: ticket.contact_person || ticket.client_name || "cliente",
          subject: ticket.subject || "",
          solution: solution.trim() || "",
          observations: observations.trim() || "",
          advisorName: advisorName || "Asesor MIDA",
          advisorEmail: advisorEmail || "",
        }),
      });
    }

    onUpdated();
    onClose();
  }

  async function cargarComentarios() {
    setLoadingComments(true);

    const { data, error } = await supabase
      .from("ticket_comments")
      .select("*")
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: false });

    setLoadingComments(false);

    if (error) {
      console.error(error.message);
      return;
    }

    setComments(data || []);
  }

  async function cargarActividades() {
    setLoadingActivities(true);

    const { data, error } = await supabase
      .from("ticket_activity")
      .select("*")
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: false });

    setLoadingActivities(false);

    if (error) {
      console.error(error.message);
      return;
    }

    setActivities(data || []);
  }

  useEffect(() => {
    cargarComentarios();
    cargarActividades();
  }, [ticket.id]);

  useEffect(() => {
    window.history.pushState({ modalOpen: true }, "", window.location.href);

    const handleBackButton = () => {
      onClose();
    };

    window.addEventListener("popstate", handleBackButton);

    return () => {
      window.removeEventListener("popstate", handleBackButton);
    };
  }, [onClose]);

  async function agregarComentario() {
    if (!newComment.trim()) {
      alert("Escribe un comentario.");
      return;
    }

    setSavingComment(true);

    const { error } = await supabase.from("ticket_comments").insert([
      {
        ticket_id: ticket.id,
        content: newComment.trim(),
        is_internal: true,
        advisor_name: advisorName || null,
        user_id: advisorUserId || null,
      },
    ]);

    setSavingComment(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    await supabase.from("ticket_activity").insert([
      {
        ticket_id: ticket.id,
        ticket_number: ticket.ticket_number || null,
        activity_type: "comment_added",
        description: `Comentario agregado: ${newComment.trim()}`,
        advisor_name: advisorName || null,
        user_id: advisorUserId || null,
      },
    ]);

    if (ticket.client_email) {
      await fetch("/api/tickets/send-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "comment",
          email: ticket.client_email,
          ticketNumber: ticket.ticket_number || ticket.id,
          companyName: ticket.company_name || "",
          contactName: ticket.contact_person || ticket.client_name || "cliente",
          subject: ticket.subject || "",
          comment: newComment.trim(),
          advisorName: advisorName || "Asesor MIDA",
          advisorEmail: advisorEmail || "",
        }),
      });
    }

    setNewComment("");
    await cargarComentarios();
    await cargarActividades();
  }

  function enviarWhatsApp() {
    if (!ticket.client_phone) {
      showToast("El ticket no tiene teléfono registrado.", "error");
      return;
    }

    const telefono = ticket.client_phone.replace(/\D/g, "");

    const statusText =
      statusId === 1 ? "Abierto" : statusId === 2 ? "En proceso" : "Cerrado";

    const statusMessage =
      statusId === 1
        ? "Se ha registrado tu ticket de soporte."
        : statusId === 2
          ? "Tu ticket continúa en atención por nuestro equipo."
          : "Tu ticket ha sido resuelto y cerrado.";

    const mensaje = `
Hola ${ticket.contact_person || ticket.client_name || ""}.

${statusMessage}

🎫 Ticket: ${ticket.ticket_number || ticket.id}
🏢 Empresa: ${ticket.company_name || "-"}
📌 Asunto: ${ticket.subject || "-"}
📊 Estatus: ${statusText}
👨‍💻 Asesor: ${advisorName || "Soporte MIDA"}

Gracias por contactar a Soporte MIDA.
  `.trim();

    const url = `https://wa.me/52${telefono}?text=${encodeURIComponent(mensaje)}`;

    window.open(url, "_blank");
  }

  function enviarUltimoComentarioWhatsApp() {
    if (!ticket.client_phone) {
      showToast("El ticket no tiene teléfono registrado.", "error");
      return;
    }

    if (comments.length === 0) {
      showToast("Este ticket aún no tiene comentarios.", "error");
      return;
    }

    const telefono = ticket.client_phone.replace(/\D/g, "");
    const ultimoComentario = comments[0];

    const mensaje = `
Hola ${ticket.contact_person || ticket.client_name || ""}.

Te compartimos una actualización de tu ticket de soporte.

🎫 Ticket: ${ticket.ticket_number || ticket.id}
📌 Asunto: ${ticket.subject || "-"}

💬 Comentario:
${ultimoComentario.content}

👨‍💻 Asesor: ${ultimoComentario.advisor_name || advisorName || "Soporte MIDA"}

Gracias por contactar a Soporte MIDA.
  `.trim();

    const url = `https://wa.me/52${telefono}?text=${encodeURIComponent(mensaje)}`;

    window.open(url, "_blank");
  }

  function getActivityIcon(type: string) {
    if (type === "comment_added") return "💬";
    if (type === "status_changed") return "🔄";
    if (type === "ticket_closed") return "✅";
    if (type === "ticket_assigned") return "👤";
    if (type === "ticket_reassigned") return "🔁";
    if (type === "ticket_created_unassigned") return "⚪";
    return "📝";
  }

  function getActivityClass(type: string) {
    if (type === "comment_added") {
      return "bg-blue-50 border-blue-200";
    }

    if (type === "status_changed") {
      return "bg-yellow-50 border-yellow-200";
    }

    if (type === "ticket_closed") {
      return "bg-green-50 border-green-200";
    }
    if (type === "ticket_assigned" || type === "ticket_reassigned") {
      return "bg-purple-50 border-purple-200";
    }

    if (type === "ticket_created_unassigned") {
      return "bg-slate-50 border-slate-200";
    }

    return "bg-[#F2F2F2] border-[#618FCE]/20";
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-3 py-6">
      <div className="bg-[#F2F2F2] text-[#0F41A6] w-full max-w-3xl rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto border border-[#618FCE]/30">
        <div className="p-5 border-b border-[#618FCE]/20 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-sm text-[#0F41A6]/60">
              Ticket {ticket.ticket_number || ticket.id}
            </p>
            <h2 className="text-2xl font-bold">
              {ticket.company_name || ticket.client_name || "Sin cliente"}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition text-[#0F41A6] text-2xl font-semibold"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <div className="p-5 space-y-6">
          <section className="bg-white rounded-xl p-4 border border-[#618FCE]/20">
            <h3 className="font-bold mb-3">Información del ticket</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <p>
                <span className="font-semibold">Contacto:</span>{" "}
                {ticket.contact_person || ticket.client_name || "-"}
              </p>
              <p>
                <span className="font-semibold">Teléfono:</span>{" "}
                {ticket.client_phone || "-"}
              </p>
              <p>
                <span className="font-semibold">Correo:</span>{" "}
                {ticket.client_email || "-"}
              </p>
              <p>
                <span className="font-semibold">Sistema:</span>{" "}
                {ticket.system_contpaqi || "-"}
              </p>
              <p>
                <span className="font-semibold">Prioridad:</span>{" "}
                {ticket.priority || "-"}
              </p>
              <p>
                <span className="font-semibold">Medio:</span>{" "}
                {ticket.contact_channel || "-"}
              </p>
              <p>
                <span className="font-semibold">Asesor:</span>{" "}
                {ticket.assigned_by || "-"}
              </p>
              <p className="md:col-span-2">
                <span className="font-semibold">Asunto:</span>{" "}
                {ticket.subject || "-"}
              </p>
              <p className="md:col-span-2">
                <span className="font-semibold">Descripción:</span>{" "}
                {ticket.description || "-"}
              </p>
            </div>
          </section>

          <section className="bg-white rounded-xl p-4 border border-[#618FCE]/20">
            <h3 className="font-bold mb-3">Seguimiento</h3>

            {advisorRole === "admin" && (
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Asignar asesor
                </label>

                <select
                  value={assignedUserId}
                  onChange={(e) => {
                    const userId = e.target.value;

                    setAssignedUserId(userId);

                    const selected = advisorsList.find(
                      (item) => item.user_id === userId,
                    );

                    setAssignedAdvisorName(selected?.name || "");
                  }}
                  className="w-full border border-[#618FCE]/40 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
                >
                  <option value="">Sin asignar</option>

                  {advisorsList
                    .filter((item) => item.active !== false && item.user_id)
                    .map((item) => (
                      <option key={item.id} value={item.user_id || ""}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Estatus
                </label>
                <select
                  value={statusId}
                  onChange={(e) => setStatusId(Number(e.target.value))}
                  className="w-full border border-[#618FCE]/40 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
                >
                  <option value={1}>Abierto</option>
                  <option value={2}>En proceso</option>
                  <option value={3}>Cerrado</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">
                  Causa
                </label>
                <textarea
                  rows={3}
                  value={cause}
                  onChange={(e) => setCause(e.target.value)}
                  className="w-full border border-[#618FCE]/40 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">
                  Solución
                </label>
                <textarea
                  rows={3}
                  value={solution}
                  onChange={(e) => setSolution(e.target.value)}
                  className="w-full border border-[#618FCE]/40 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">
                  Observaciones
                </label>
                <textarea
                  rows={3}
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  className="w-full border border-[#618FCE]/40 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
                />
              </div>
            </div>
          </section>

          <TicketAttachments
            ticketId={ticket.id}
            ticketNumber={ticket.ticket_number}
            advisorName={advisorName}
            advisorUserId={advisorUserId}
            showToast={showToast}
          />

          <section className="bg-white rounded-xl p-4 border border-[#618FCE]/20">
            <h3 className="font-bold mb-3">Comentarios del ticket</h3>

            <div className="space-y-3">
              <textarea
                rows={3}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Agregar comentario o avance del ticket"
                className="w-full border border-[#618FCE]/40 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
              />

              <button
                type="button"
                onClick={agregarComentario}
                disabled={savingComment}
                className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-3 rounded-lg font-semibold transition disabled:opacity-60"
              >
                {savingComment ? "Agregando..." : "Agregar comentario"}
              </button>
            </div>

            <div className="mt-6 border-t border-[#618FCE]/20 pt-4">
              <h4 className="font-bold mb-3">Comentarios</h4>

              {loadingComments && (
                <p className="text-sm text-[#0F41A6]/70">
                  Cargando comentarios...
                </p>
              )}

              {!loadingComments && comments.length === 0 && (
                <p className="text-sm text-[#0F41A6]/70">
                  Aún no hay comentarios para este ticket.
                </p>
              )}

              <div className="space-y-3">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="bg-[#F2F2F2] rounded-lg p-3 border border-[#618FCE]/20"
                  >
                    <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-2">
                      <p className="font-semibold">
                        {comment.advisor_name || "Asesor"}
                      </p>

                      <p className="text-xs text-[#0F41A6]/60">
                        {comment.created_at
                          ? new Date(comment.created_at).toLocaleString()
                          : ""}
                      </p>
                    </div>

                    <p className="text-sm whitespace-pre-line">
                      {comment.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-white rounded-xl p-4 border border-[#618FCE]/20">
            <h3 className="font-bold mb-3">Historial del ticket</h3>

            {loadingActivities && (
              <p className="text-sm text-[#0F41A6]/70">Cargando actividad...</p>
            )}

            {!loadingActivities && activities.length === 0 && (
              <p className="text-sm text-[#0F41A6]/70">
                Aún no hay actividad registrada para este ticket.
              </p>
            )}

            <div className="space-y-3">
              {activities.map((activity) => (
                <div
                  key={activity.id}
                  className={`rounded-lg p-3 border ${getActivityClass(activity.activity_type)}`}
                >
                  <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-2">
                    <p className="font-semibold">
                      {activity.advisor_name || "Sistema"}
                    </p>

                    <p className="text-xs text-[#0F41A6]/60">
                      {activity.created_at
                        ? new Date(activity.created_at).toLocaleString()
                        : ""}
                    </p>
                  </div>

                  <p className="text-sm whitespace-pre-line">
                    <span className="mr-2">
                      {getActivityIcon(activity.activity_type)}
                    </span>
                    {activity.description || activity.activity_type}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="flex flex-col md:flex-row gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="bg-white text-[#0F41A6] border border-[#618FCE]/40 hover:bg-[#F2F2F2] px-5 py-3 rounded-lg font-semibold transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardarCambios}
              disabled={saving}
              className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-3 rounded-lg font-semibold transition disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>

            <button
              type="button"
              onClick={enviarWhatsApp}
              className="bg-[#25D366] hover:bg-[#1DA851] text-white px-5 py-3 rounded-lg font-semibold transition"
            >
              WhatsApp
            </button>

            <button
              type="button"
              onClick={cerrarTicket}
              disabled={saving}
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-3 rounded-lg font-semibold transition disabled:opacity-60"
            >
              Cerrar ticket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
