"use client";
import {adminFetch} from "@/app/lib/admin-fetch";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { Eye, EyeOff, MailCheck } from "lucide-react";

type Props = {
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  onSessionTimeoutChange?: (hours: number) => void;
  onSettingsUpdated?: () => void;
};

export default function SystemSettings({
  showToast,
  onSessionTimeoutChange,
  onSettingsUpdated,
}: Props) {
  const [settingId, setSettingId] = useState<string | null>(null);
  const [sessionTimeoutHours, setSessionTimeoutHours] = useState("8");
  const [attachmentLimitMb, setAttachmentLimitMb] = useState("10");
  const [hourlyRate, setHourlyRate] = useState("0");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [showSmtpPassword, setShowSmtpPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "general" | "identidad" | "correo" | "branding"
  >("general");
  const [systemName, setSystemName] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [phoneText, setPhoneText] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [faviconUrl, setFaviconUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [emailFrom, setEmailFrom] = useState("");
  const [emailFromName, setEmailFromName] = useState("");
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [testEmailTo, setTestEmailTo] = useState("");

  async function loadSettings() {
    setLoading(true);

    const { data, error } = await supabase
      .from("system_settings")
      .select(
        `
  id,
  session_timeout_hours,
  attachment_limit_mb,
  hourly_rate,
  company_name,
  system_name,
  support_email,
  phone_text,
  whatsapp_number,
  whatsapp_message,
  logo_url,
  favicon_url,
  email_from,
  email_from_name,
  smtp_host,
  smtp_port,
  smtp_user,
  smtp_secure
`,
      )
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
      setHourlyRate(String(data.hourly_rate ?? 0));
      setCompanyName(data.company_name ?? "");
      setSystemName(data.system_name ?? "");
      setSupportEmail(data.support_email ?? "");
      setPhoneText(data.phone_text ?? "");
      setWhatsappNumber(data.whatsapp_number ?? "");
      setWhatsappMessage(data.whatsapp_message ?? "");
      setLogoUrl(data.logo_url ?? "/logo-mida.svg");
      setFaviconUrl(data.favicon_url ?? "/favicon.ico");
      setEmailFrom(data.email_from ?? "");
      setEmailFromName(data.email_from_name ?? "");
      setSmtpHost(data.smtp_host ?? "");
      setSmtpPort(String(data.smtp_port ?? 587));
      setSmtpUser(data.smtp_user ?? "");
      const response=await adminFetch("/api/settings/email");
      if(response.ok){const info=await response.json();setSmtpPassword(info.hasPassword?"********":"");}
      else showToast("No se pudo verificar la configuración SMTP.","error");
      setSmtpSecure(Boolean(data.smtp_secure));
      onSessionTimeoutChange?.(Number(data.session_timeout_hours ?? 8));
    }
  }

  useEffect(() => {
    async function initSettings() {
      await loadSettings();
    }

    initSettings();
  }, []);

  async function saveSettings() {
    if (!settingId) {
      showToast("No se encontró configuración del sistema.", "error");
      return;
    }

    const timeout = Number(sessionTimeoutHours);
    const limit = Number(attachmentLimitMb);
    const rate = Number(hourlyRate);

    if (!timeout || timeout <= 0) {
      showToast("El tiempo de sesión debe ser mayor a 0.", "error");
      return;
    }

    if (!limit || limit <= 0) {
      showToast("El límite de adjuntos debe ser mayor a 0.", "error");
      return;
    }

    if (rate < 0) {
      showToast("El costo por hora no puede ser negativo.", "error");
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from("system_settings")
      .update({
        session_timeout_hours: timeout,
        attachment_limit_mb: limit,
        hourly_rate: rate,
        company_name: companyName,
        system_name: systemName,
        support_email: supportEmail,
        phone_text: phoneText,
        whatsapp_number: whatsappNumber,
        whatsapp_message: whatsappMessage,
        logo_url: logoUrl,
        favicon_url: faviconUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", settingId);

    setSaving(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    const emailResponse = await adminFetch("/api/settings/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        settingId,
        emailFrom,
        emailFromName,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpPassword,
        smtpSecure,
      }),
    });

    const emailResult = await emailResponse.json();

    if (!emailResponse.ok) {
      showToast(
        emailResult.error || "No se pudo guardar el correo SMTP.",
        "error",
      );
      return;
    }

    onSessionTimeoutChange?.(timeout);
    await loadSettings();
    onSettingsUpdated?.();
    showToast("Configuración guardada correctamente.", "success");
  }

  async function testSmtp() {
    if (!testEmailTo.trim()) {
      showToast("Escribe un correo destino para la prueba.", "error");
      return;
    }

    setTestingSmtp(true);

    const response = await adminFetch("/api/settings/email/test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        settingId,
        to: testEmailTo,
        emailFrom,
        emailFromName,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpPassword,
        smtpSecure,
      }),
    });

    const result = await response.json();

    setTestingSmtp(false);

    if (!response.ok) {
      showToast(
        result.error || "No se pudo enviar el correo de prueba.",
        "error",
      );
      return;
    }

    showToast("Correo de prueba enviado correctamente.", "success");
  }

  async function uploadBrandingFile(file: File, type: "logo" | "favicon") {
    const validTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/svg+xml",
      "image/x-icon",
      "image/vnd.microsoft.icon",
    ];

    if (!validTypes.includes(file.type)) {
      showToast(
        "Formato no permitido. Usa PNG, JPG, WEBP, SVG o ICO.",
        "error",
      );
      return;
    }

    const maxSizeMb = 2;
    const maxSizeBytes = maxSizeMb * 1024 * 1024;

    if (file.size > maxSizeBytes) {
      showToast("El archivo no debe superar 2 MB.", "error");
      return;
    }

    const extension = file.name.split(".").pop() || "png";
    const fileName = `${type}-${Date.now()}.${extension}`;
    const filePath = `${type}/${fileName}`;

    if (type === "logo") {
      setUploadingLogo(true);
    } else {
      setUploadingFavicon(true);
    }

    const { error } = await supabase.storage
      .from("branding")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
      });

    if (type === "logo") {
      setUploadingLogo(false);
    } else {
      setUploadingFavicon(false);
    }

    if (error) {
      showToast(error.message, "error");
      return;
    }

    const { data } = supabase.storage.from("branding").getPublicUrl(filePath);

    if (type === "logo") {
      setLogoUrl(data.publicUrl);
    } else {
      setFaviconUrl(data.publicUrl);
    }

    showToast(
      "Archivo subido correctamente. Guarda la configuración.",
      "success",
    );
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

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "general", label: "General" },
          { key: "identidad", label: "Identidad" },
          { key: "correo", label: "Correo SMTP" },
          { key: "branding", label: "Branding" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() =>
              setActiveTab(
                tab.key as "general" | "identidad" | "correo" | "branding",
              )
            }
            className={`rounded-t-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.key
                ? "bg-[#0540F2] text-white"
                : "bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {activeTab === "general" && (
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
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
                <option value="0.5">30 minutos</option>
                <option value="1">1 hora</option>
                <option value="2">2 horas</option>
                <option value="4">4 horas</option>
                <option value="8">8 horas</option>
                <option value="12">12 horas</option>
                <option value="24">24 horas</option>
              </select>

              <p className="text-xs text-slate-400 mt-1">
                Si el usuario no tiene actividad durante este tiempo, se cerrará
                la sesión.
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
            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Costo por hora
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />

              <p className="text-xs text-slate-400 mt-1">
                Se usará para calcular el costo estimado al cerrar tickets.
              </p>
            </div>
          </div>
        </section>
      )}

      {activeTab === "identidad" && (
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
          <h4 className="text-lg font-bold text-[#0F41A6] mb-1">
            Identidad y contacto
          </h4>

          <p className="text-sm text-slate-500 mb-4">
            Datos visibles del sistema y medios de atención.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Nombre empresa
              </label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Nombre sistema
              </label>
              <input
                value={systemName}
                onChange={(e) => setSystemName(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Correo soporte
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Teléfono
              </label>
              <input
                value={phoneText}
                onChange={(e) => setPhoneText(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                WhatsApp
              </label>
              <input
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            {/* <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
              Mensaje predeterminado WhatsApp
            </label>
            <textarea
              rows={3}
              value={whatsappMessage}
              onChange={(e) => setWhatsappMessage(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
            />
          </div> */}
          </div>
        </section>
      )}
      {activeTab === "correo" && (
        <div className="pt-2">
          <h4 className="text-lg font-bold text-[#0F41A6] mb-1">
            Configuración de correo SMTP
          </h4>

          <p className="text-sm text-slate-500 mb-4">
            Datos del servidor que se usará para enviar correos automáticos.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Correo remitente
              </label>
              <input
                type="email"
                value={emailFrom}
                onChange={(e) => setEmailFrom(e.target.value)}
                placeholder="soporte@tuempresa.com"
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Nombre remitente
              </label>
              <input
                value={emailFromName}
                onChange={(e) => setEmailFromName(e.target.value)}
                placeholder="Soporte MIDA"
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Servidor SMTP
              </label>
              <input
                value={smtpHost}
                onChange={(e) => setSmtpHost(e.target.value)}
                placeholder="smtp.gmail.com"
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Puerto
              </label>
              <input
                type="number"
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                placeholder="587"
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Usuario SMTP
              </label>
              <input
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
                placeholder="usuario@tuempresa.com"
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F41A6] mb-1">
                Contraseña SMTP
              </label>
              <div className="relative">
                <input
                  type={showSmtpPassword ? "text" : "password"}
                  value={smtpPassword}
                  onChange={(e) => setSmtpPassword(e.target.value)}
                  placeholder="Contraseña o app password"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 pr-12 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
                />

                <button
                  type="button"
                  onClick={() => setShowSmtpPassword(!showSmtpPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0540F2]"
                >
                  {showSmtpPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <label className="md:col-span-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <input
                type="checkbox"
                checked={smtpSecure}
                onChange={(e) => setSmtpSecure(e.target.checked)}
              />
              <span className="text-sm font-semibold text-[#0F41A6]">
                Usar conexión segura SSL/TLS
              </span>
            </label>
          </div>

          <p className="text-xs text-slate-400 mt-3">
            Para puerto 465 normalmente se activa SSL/TLS. Para puerto 587
            normalmente se deja desactivado y usa STARTTLS.
          </p>
          <div className="mt-5 rounded-2xl border border-blue-100 bg-white p-4">
            <h5 className="text-sm font-bold text-[#0F41A6] mb-1">
              Probar configuración SMTP
            </h5>

            <p className="text-xs text-slate-500 mb-3">
              Envía un correo de prueba para validar que los datos SMTP
              funcionan.
            </p>

            <div className="flex flex-col md:flex-row gap-3">
              <input
                type="email"
                value={testEmailTo}
                onChange={(e) => setTestEmailTo(e.target.value)}
                placeholder="correo@destino.com"
                className="flex-1 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />

              <button
                type="button"
                disabled={testingSmtp}
                onClick={testSmtp}
                className="inline-flex items-center justify-center gap-2 bg-[#0F41A6] hover:bg-[#0540F2] text-white px-4 py-2.5 rounded-xl font-semibold transition disabled:opacity-60"
              >
                <MailCheck size={18} />
                {testingSmtp ? "Enviando..." : "Probar SMTP"}
              </button>
            </div>
          </div>
        </div>
      )}
      {activeTab === "branding" && (
        <div className="pt-2">
          <h4 className="text-lg font-bold text-[#0F41A6] mb-1">Branding</h4>

          <p className="text-sm text-slate-500 mb-4">
            Personaliza el logo principal y el favicon del sistema.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50">
              <p className="text-sm font-semibold text-[#0F41A6] mb-3">
                Logo principal
              </p>

              <div className="bg-white border border-slate-200 rounded-xl p-4 mb-3 flex items-center justify-center min-h-[120px]">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Logo del sistema"
                    className="max-h-20 max-w-full object-contain"
                  />
                ) : (
                  <p className="text-sm text-slate-400">Sin logo</p>
                )}
              </div>

              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.svg"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    uploadBrandingFile(file, "logo");
                  }
                }}
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#0540F2] file:px-4 file:py-2 file:text-white file:font-semibold hover:file:bg-[#0F41A6]"
              />

              {uploadingLogo && (
                <p className="text-xs text-slate-500 mt-2">Subiendo logo...</p>
              )}
            </div>

            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50">
              <p className="text-sm font-semibold text-[#0F41A6] mb-3">
                Favicon
              </p>

              <div className="bg-white border border-slate-200 rounded-xl p-4 mb-3 flex items-center justify-center min-h-[120px]">
                {faviconUrl ? (
                  <img
                    src={faviconUrl}
                    alt="Favicon del sistema"
                    className="h-12 w-12 object-contain"
                  />
                ) : (
                  <p className="text-sm text-slate-400">Sin favicon</p>
                )}
              </div>

              <input
                type="file"
                accept=".ico,.png,.jpg,.jpeg,.webp,.svg"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    uploadBrandingFile(file, "favicon");
                  }
                }}
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#0540F2] file:px-4 file:py-2 file:text-white file:font-semibold hover:file:bg-[#0F41A6]"
              />

              {uploadingFavicon && (
                <p className="text-xs text-slate-500 mt-2">
                  Subiendo favicon...
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      <div className="flex justify-end pt-2">
        <button
          type="button"
          disabled={saving}
          onClick={saveSettings}
          className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-2.5 rounded-xl font-semibold transition disabled:opacity-60"
        >
          {saving ? "Guardando..." : "Guardar configuración"}
        </button>
      </div>
    </div>
  );
}
