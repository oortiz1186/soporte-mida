"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

type Props = {
  onClose: () => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
};

export default function ChangePasswordModal({ onClose, showToast }: Props) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (password.length < 8) {
      showToast("La contraseña debe tener mínimo 8 caracteres.", "error");
      return;
    }

    if (password !== confirmPassword) {
      showToast("Las contraseñas no coinciden.", "error");
      return;
    }

    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      password,
    });

    setSaving(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    showToast("Contraseña actualizada correctamente.", "success");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-bold text-[#0F41A6]">
            Cambiar contraseña
          </h3>

          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full text-2xl font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Nueva contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Confirmar contraseña
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full rounded-xl bg-[#0540F2] px-5 py-2.5 font-semibold text-white hover:bg-[#0F41A6] disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar contraseña"}
          </button>
        </div>
      </div>
    </div>
  );
}