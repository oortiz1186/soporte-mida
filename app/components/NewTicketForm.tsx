"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";
import { CONTACT_CHANNELS, TICKET_PRIORITIES } from "../components/config/ticketOptions";
//import Toast from "../components/Toast";

type Props = {
  onClose: () => void;
  onCreated: () => void;
  advisorName?: string;
  advisorUserId?: string;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  advisorEmail?: string;
};

export default function NewTicketForm({
  onClose,
  onCreated,
  advisorName,
  advisorUserId,
  showToast,
  advisorEmail,
}: Props) {
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [systemContpaqi, setSystemContpaqi] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [contactChannel, setContactChannel] = useState("WhatsApp");
  const [clientEmail, setClientEmail] = useState("");
  const [priority, setPriority] = useState("Media");
  const [saving, setSaving] = useState(false);

  async function guardarTicket(e: React.FormEvent) {
    e.preventDefault();

    if (!companyName || !contactPerson || !systemContpaqi || !subject) {
      showToast("Completa empresa, contacto, sistema y asunto.", "error");
      return;
    }

    setSaving(true);

    const { data: createdTicket, error } = await supabase
      .from("tickets")
      .insert([
        {
          company_name: companyName.trim(),
          client_name: contactPerson.trim(),
          client_phone: clientPhone.trim() || null,
          contact_person: contactPerson.trim(),
          system_contpaqi: systemContpaqi.trim(),
          subject: subject.trim(),
          description: description.trim() || subject.trim(),
          contact_channel: contactChannel,
          priority,
          status_id: 1,
          user_id: advisorUserId || null,
          assigned_by: advisorName || null,
          start_time: new Date().toTimeString().slice(0, 8),
          client_email: clientEmail.trim() || null,
        },
      ])
      .select()
      .single();

    setSaving(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    if (clientEmail.trim()) {
      await fetch("/api/tickets/send-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "created",
          email: clientEmail.trim(),
          ticketNumber: createdTicket?.ticket_number || createdTicket?.id,
          companyName: companyName.trim(),
          contactName: contactPerson.trim(),
          subject: subject.trim(),
          description: description.trim() || subject.trim(),
          system: systemContpaqi.trim(),
          priority,
          advisorName: advisorName || "Asesor MIDA",
          advisorEmail: advisorEmail || "",
        }),
      });
    }

    onCreated();
    onClose();
  }

  const inputClass =
    "w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]";
  const labelClass = "block text-sm font-semibold text-[#0F41A6] mb-1";

  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-6 mt-6 border border-[#618FCE]/20">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#0F41A6]">Nuevo Ticket</h2>
        <p className="text-sm text-[#0F41A6]/70">
          Registra la solicitud inicial del cliente.
        </p>
      </div>

      <form onSubmit={guardarTicket} className="space-y-6">
        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Datos del cliente</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Empresa *</label>
              <input
                className={inputClass}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Contacto *</label>
              <input
                className={inputClass}
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Teléfono</label>
              <input
                className={inputClass}
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Correo electrónico</label>
              <input
                type="email"
                className={inputClass}
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Medio de contacto</label>
              <select
                className={inputClass}
                value={contactChannel}
                onChange={(e) => setContactChannel(e.target.value)}
              >
                {CONTACT_CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>
                    {channel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Datos del soporte</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Sistema *</label>
              <input
                className={inputClass}
                value={systemContpaqi}
                onChange={(e) => setSystemContpaqi(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Asunto *</label>
              <input
                className={inputClass}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Prioridad</label>
              <select
                className={inputClass}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Descripción</h3>

          <textarea
            className={inputClass}
            placeholder="Describe brevemente el problema o solicitud"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </section>

        <div className="flex flex-col md:flex-row gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-3 rounded-lg font-semibold transition disabled:opacity-60 w-full md:w-auto"
          >
            {saving ? "Guardando..." : "Guardar Ticket"}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="bg-white text-[#0F41A6] border border-[#618FCE]/40 px-5 py-3 rounded-lg font-semibold w-full md:w-auto"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
