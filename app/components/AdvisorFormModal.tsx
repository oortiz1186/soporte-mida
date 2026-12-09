"use client";
import { adminFetch } from "@/app/lib/admin-fetch";

import { useEffect, useState } from "react";

type Props = {
  onClose: () => void;
  onCreated: (data: {
    name: string;
    email: string;
    tempPassword: string;
  }) => Promise<void>;
  onError?: (message: string) => void;
};

export default function AdvisorFormModal({
  onClose,
  onCreated,
  onError,
}: Props) {
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "soporte",
    group_jid: "",
  });

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await adminFetch("/api/advisors/create", {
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
      onError?.(error.message || "No se pudo crear el asesor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[95vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4 rounded-t-2xl">
          <h2 className="text-xl font-bold text-[#0F41A6]">Nuevo Asesor</h2>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-800 hover:bg-gray-100 text-2xl font-bold transition"
            aria-label="Cerrar modal"
          >
            ×
          </button>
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
              className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={loading}
              className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-4 py-2 rounded-lg font-semibold transition disabled:opacity-50"
            >
              {loading ? "Creando..." : "Crear asesor"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
