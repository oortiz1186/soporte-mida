"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

type Props = {
  onClose: () => void;
  onCreated: () => void;
};

export default function NewTicketForm({ onClose, onCreated }: Props) {
  const [clientName, setClientName] = useState("");
  const [systemContpaqi, setSystemContpaqi] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Media");
  const [saving, setSaving] = useState(false);

  async function guardarTicket(e: React.FormEvent) {
    e.preventDefault();

    if (!clientName || !systemContpaqi || !description) {
      alert("Completa cliente, sistema y descripción.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("tickets").insert([
      {
        client_name: clientName,
        system_contpaqi: systemContpaqi,
        description,
        priority,
        status_id: 1,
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

  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-6 mt-6 border border-[#618FCE]/20">
      <h2 className="text-xl font-bold text-[#0F41A6] mb-4">
        Nuevo Ticket
      </h2>

      <form onSubmit={guardarTicket} className="space-y-4">
        <input
          className="w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white"
          placeholder="Cliente"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
        />

        <input
          className="w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white"
          placeholder="Sistema CONTPAQi"
          value={systemContpaqi}
          onChange={(e) => setSystemContpaqi(e.target.value)}
        />

        <textarea
          className="w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white"
          placeholder="Descripción del problema"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <select
          className="w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option>Baja</option>
          <option>Media</option>
          <option>Alta</option>
          <option>Urgente</option>
        </select>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-3 rounded-lg font-semibold transition"
          >
            {saving ? "Guardando..." : "Guardar Ticket"}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="bg-white text-[#0F41A6] border border-[#618FCE]/40 px-5 py-3 rounded-lg font-semibold"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}