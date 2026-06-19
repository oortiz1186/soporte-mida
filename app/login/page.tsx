"use client";

import { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    async function revisarSesion() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        window.location.href = "/";
      }
    }

    revisarSesion();
  }, []);

  async function iniciarSesion(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setMensaje("");
    const emailLimpio = email.trim();

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailLimpio,
        password,
      });

      if (error) {
        setMensaje(error.message);
        return;
      }

      const { data: advisor, error: advisorError } = await supabase
        .from("advisors")
        .select("*")
        .eq("email", emailLimpio)
        .eq("active", true)
        .single();

      if (!advisor) {
        await supabase.auth.signOut();
        setMensaje("Usuario no autorizado.");
        return;
      }

      window.location.href = "/";
    } catch {
      setMensaje("Error al iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  async function recuperarPassword() {
    setMensaje("");

    const emailLimpio = email.trim();

    if (!emailLimpio) {
      setMensaje("Escribe tu correo para recuperar la contraseña.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(emailLimpio, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        setMensaje(error.message);
        return;
      }

      setMensaje("Te enviamos un correo para restablecer tu contraseña.");
    } catch {
      setMensaje("Error al enviar el correo de recuperación.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0F41A6] px-4">
      <div className="bg-[#F2F2F2] rounded-2xl shadow-xl p-8 w-full max-w-md border border-[#618FCE]/20">
        <div className="text-center mb-8">
          <img
            src="/logo-mida.svg"
            alt="MIDA"
            className="h-14 w-auto mx-auto mb-4"
          />

          <h1 className="text-2xl font-bold text-[#0F41A6]">Soporte MIDA</h1>

          <p className="text-sm text-[#0F41A6]/70 mt-2">
            Ingresa con tu cuenta de asesor
          </p>
        </div>

        <form onSubmit={iniciarSesion} className="space-y-4">
          <input
            type="email"
            placeholder="Correo"
            className="w-full border border-[#618FCE]/40 rounded-lg px-4 py-3 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Contraseña"
              className="w-full border border-[#618FCE]/40 rounded-lg px-4 py-3 pr-12 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0540F2]"
              aria-label={
                showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
              }
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={recuperarPassword}
              disabled={loading}
              className="text-sm font-medium text-[#0540F2] hover:underline disabled:opacity-50"
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0540F2] hover:bg-[#0F41A6] text-white py-3 rounded-lg font-semibold transition"
          >
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>

        {mensaje && (
          <p className="mt-4 text-center text-sm text-red-600">{mensaje}</p>
        )}
      </div>
    </div>
  );
}
