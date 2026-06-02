"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

type Props = {
  onClose: () => void;
  onCreated: () => void;
};

export default function NewTicketForm({ onClose, onCreated }: Props) {
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [systemContpaqi, setSystemContpaqi] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [cause, setCause] = useState("");
  const [solution, setSolution] = useState("");
  const [observations, setObservations] = useState("");
  const [contactChannel, setContactChannel] = useState("WhatsApp");
  const [assignedBy, setAssignedBy] = useState("");
  const [priority, setPriority] = useState("Media");
  const [statusId, setStatusId] = useState(1);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [saving, setSaving] = useState(false);

  function getDuration() {
    if (!startTime || !endTime) return null;

    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const start = sh * 60 + sm;
    const end = eh * 60 + em;

    if (end < start) return null;
    return end - start;
  }

  async function guardarTicket(e: React.FormEvent) {
    e.preventDefault();

    if (!companyName || !contactPerson || !systemContpaqi || !subject) {
      alert("Completa empresa, contacto, sistema y asunto.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("tickets").insert([
      {
        company_name: companyName.trim(),
        client_name: contactPerson.trim(),
        client_phone: clientPhone.trim() || null,
        contact_person: contactPerson.trim(),
        system_contpaqi: systemContpaqi.trim(),
        subject: subject.trim(),
        description: description.trim() || subject.trim(),
        cause: cause.trim() || null,
        solution: solution.trim() || null,
        observations: observations.trim() || null,
        contact_channel: contactChannel,
        assigned_by: assignedBy.trim() || null,
        priority,
        status_id: statusId,
        start_time: startTime || null,
        end_time: endTime || null,
        duration: getDuration(),
        closed_at: statusId === 3 ? new Date().toISOString() : null,
      },
    ]);

    setSaving(false);

    if (error) {
      alert(error.message);
      return;
    }

    onCreated();
    onClose();
  }

  const inputClass =
    "w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]";
  const labelClass = "block text-sm font-semibold text-[#0F41A6] mb-1";
  const duration = getDuration();

  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-6 mt-6 border border-[#618FCE]/20">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2 mb-6">
        <div>
          <h2 className="text-xl font-bold text-[#0F41A6]">Nuevo Ticket</h2>
          <p className="text-sm text-[#0F41A6]/70">
            Registro completo de atención para soporte MIDA.
          </p>
        </div>

        {duration !== null && (
          <div className="bg-white text-[#0F41A6] border border-[#618FCE]/30 rounded-lg px-4 py-2 text-sm font-semibold">
            Duración: {duration} min
          </div>
        )}
      </div>

      <form onSubmit={guardarTicket} className="space-y-6">
        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Datos del cliente</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Empresa *</label>
              <input className={inputClass} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            </div>

            <div>
              <label className={labelClass}>Contacto *</label>
              <input className={inputClass} value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
            </div>

            <div>
              <label className={labelClass}>Teléfono</label>
              <input className={inputClass} value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} />
            </div>

            <div>
              <label className={labelClass}>Medio de contacto</label>
              <select className={inputClass} value={contactChannel} onChange={(e) => setContactChannel(e.target.value)}>
                <option>WhatsApp</option>
                <option>Teléfono</option>
                <option>Correo</option>
                <option>Presencial</option>
                <option>Remoto</option>
              </select>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Datos del soporte</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Sistema *</label>
              <input className={inputClass} value={systemContpaqi} onChange={(e) => setSystemContpaqi(e.target.value)} />
            </div>

            <div>
              <label className={labelClass}>Asunto *</label>
              <input className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>

            <div>
              <label className={labelClass}>Prioridad</label>
              <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option>Baja</option>
                <option>Media</option>
                <option>Alta</option>
                <option>Urgente</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Estatus</label>
              <select className={inputClass} value={statusId} onChange={(e) => setStatusId(Number(e.target.value))}>
                <option value={1}>Abierto</option>
                <option value={2}>En proceso</option>
                <option value={3}>Cerrado con éxito</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Asignado por / Agente</label>
              <input className={inputClass} value={assignedBy} onChange={(e) => setAssignedBy(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Hora inicio</label>
                <input type="time" className={inputClass} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>

              <div>
                <label className={labelClass}>Hora fin</label>
                <input type="time" className={inputClass} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Seguimiento</h3>
          <div className="space-y-4">
            <textarea className={inputClass} placeholder="Descripción" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <textarea className={inputClass} placeholder="Causa" rows={3} value={cause} onChange={(e) => setCause(e.target.value)} />
              <textarea className={inputClass} placeholder="Solución" rows={3} value={solution} onChange={(e) => setSolution(e.target.value)} />
            </div>

            <textarea className={inputClass} placeholder="Observaciones" rows={3} value={observations} onChange={(e) => setObservations(e.target.value)} />
          </div>
        </section>

        <div className="flex flex-col md:flex-row gap-3">
          <button type="submit" disabled={saving} className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-3 rounded-lg font-semibold transition disabled:opacity-60">
            {saving ? "Guardando..." : "Guardar Ticket"}
          </button>

          <button type="button" onClick={onClose} className="bg-white text-[#0F41A6] border border-[#618FCE]/40 px-5 py-3 rounded-lg font-semibold">
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
