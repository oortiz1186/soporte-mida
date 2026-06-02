"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Ticket = {
  id: string;
  ticket_number?: string | null;
  company_name?: string | null;
  client_name?: string | null;
  client_phone?: string | null;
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
};

type Props = {
  ticket: Ticket;
  onClose: () => void;
  onUpdated: () => void;
};

export default function TicketDetailModal({
  ticket,
  onClose,
  onUpdated,
}: Props) {
  const [cause, setCause] = useState(ticket.cause || "");
  const [solution, setSolution] = useState(ticket.solution || "");
  const [observations, setObservations] = useState(ticket.observations || "");
  const [statusId, setStatusId] = useState(ticket.status_id || 1);
  const [saving, setSaving] = useState(false);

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

    const { error } = await supabase
      .from("tickets")
      .update({
        cause: cause.trim() || null,
        solution: solution.trim() || null,
        observations: observations.trim() || null,
        status_id: statusId,
        closed_at: statusId === 3 ? new Date().toISOString() : null,
      })
      .eq("id", ticket.id);

    setSaving(false);

    if (error) {
      alert(error.message);
      return;
    }

    onUpdated();
    onClose();
  }

  async function cerrarTicket() {
    setSaving(true);

    const { error } = await supabase
      .from("tickets")
      .update({
        cause: cause.trim() || null,
        solution: solution.trim() || null,
        observations: observations.trim() || null,
        status_id: 3,
        closed_at: new Date().toISOString(),
      })
      .eq("id", ticket.id);

    setSaving(false);

    if (error) {
      alert(error.message);
      return;
    }

    onUpdated();
    onClose();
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
            type="button"
            onClick={onClose}
            className="bg-white border border-[#618FCE]/40 px-4 py-2 rounded-lg font-semibold hover:bg-[#F2F2F2]"
          >
            Cerrar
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

          <div className="flex flex-col md:flex-row gap-3 justify-end">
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
