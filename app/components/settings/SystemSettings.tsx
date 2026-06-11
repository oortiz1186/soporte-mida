"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type Props = {
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  onSessionTimeoutChange?: (hours: number) => void;
};

export default function SystemSettings({
  showToast,
  onSessionTimeoutChange,
}: Props) {
  const [settingId, setSettingId] = useState<string | null>(null);
  const [sessionTimeoutHours, setSessionTimeoutHours] = useState("8");
  const [attachmentLimitMb, setAttachmentLimitMb] = useState("10");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    setLoading(true);

    const { data, error } = await supabase
      .from("system_settings")
      .select("id, session_timeout_hours, attachment_limit_mb")
      .limit(1)
      .maybeSingle();

    setLoading(false);

    if (error) {
      showToast("No se pudo cargar la configuración.", "error");
      return;
    }

    if (data) {
      setSettingId(data.id);
      setSessionTimeoutHours(String(data.session_timeout_hours ?? 8));
      setAttachmentLimitMb(String(data.attachment_limit_mb ?? 10));
      onSessionTimeoutChange?.(Number(data.session_timeout_hours ?? 8));
    }
  }

  async function saveSettings() {
    if (!settingId) {
      showToast("No se encontró configuración del sistema.", "error");
      return;
    }

    const timeout = Number(sessionTimeoutHours);
    const limit = Number(attachmentLimitMb);

    if (!timeout || timeout <= 0) {
      showToast("El tiempo de sesión debe ser mayor a 0.", "error");
      return;
    }

    if (!limit || limit <= 0) {
      showToast("El límite de adjuntos debe ser mayor a 0.", "error");
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from("system_settings")
      .update({
        session_timeout_hours: timeout,
        attachment_limit_mb: limit,
        updated_at: new Date().toISOString(),
      })
      .eq("id", settingId);

    setSaving(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    onSessionTimeoutChange?.(timeout);
    showToast("Configuración guardada correctamente.", "success");
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
        <p className="text-sm text-slate-500">Cargando configuración...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-6">
      <div>
        <h3 className="text-lg font-bold text-[#0F41A6]">
          Configuración del sistema
        </h3>
        <p className="text-sm text-slate-500">
          Ajustes generales de seguridad y operación.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
            Tiempo de cierre por inactividad
          </label>

          <select
            value={sessionTimeoutHours}
            onChange={(e) => setSessionTimeoutHours(e.target.value)}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
          >
            <option value="0.003">10 segundos prueba</option>
            <option value="0.5">30 minutos</option>
            <option value="1">1 hora</option>
            <option value="2">2 horas</option>
            <option value="4">4 horas</option>
            <option value="8">8 horas</option>
            <option value="12">12 horas</option>
            <option value="24">24 horas</option>
          </select>

          <p className="text-xs text-slate-400 mt-1">
            Si el usuario no tiene actividad durante este tiempo, se cerrará la sesión.
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
            Límite de archivos adjuntos MB
          </label>

          <input
            type="number"
            min="1"
            value={attachmentLimitMb}
            onChange={(e) => setAttachmentLimitMb(e.target.value)}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
          />

          <p className="text-xs text-slate-400 mt-1">
            Este valor queda listo para conectar después con los adjuntos.
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={saving}
        onClick={saveSettings}
        className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-2.5 rounded-xl font-semibold transition disabled:opacity-60"
      >
        {saving ? "Guardando..." : "Guardar configuración"}
      </button>
    </div>
  );
}