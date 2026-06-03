"use client";

import { useState } from "react";

type Props = {
  onClose: () => void;
  onCreated: (data: {
    name: string;
    email: string;
    tempPassword: string;
  }) => Promise<void>;
};

export default function AdvisorFormModal({ onClose, onCreated }: Props) {
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "soporte",
    group_jid: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await fetch("/api/advisors/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error);
      }

      await onCreated({
        name: form.name,
        email: form.email,
        tempPassword: result.tempPassword,
      });

      onClose();

    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold text-[#0F41A6]">Nuevo Asesor</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <input
            type="text"
            placeholder="Nombre"
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value,
              })
            }
            className="w-full border rounded-lg p-3"
            required
          />

          <input
            type="email"
            placeholder="Correo"
            value={form.email}
            onChange={(e) =>
              setForm({
                ...form,
                email: e.target.value,
              })
            }
            className="w-full border rounded-lg p-3"
            required
          />

          <select
            value={form.role}
            onChange={(e) =>
              setForm({
                ...form,
                role: e.target.value,
              })
            }
            className="w-full border rounded-lg p-3"
          >
            <option value="soporte">Soporte</option>

            <option value="admin">Administrador</option>
          </select>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-lg"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={loading}
              className="bg-[#0540F2] text-white px-4 py-2 rounded-lg"
            >
              {loading ? "Creando..." : "Crear asesor"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
