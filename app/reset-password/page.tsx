"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";
import { Eye, EyeOff } from "lucide-react";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function cambiarPassword(e: React.FormEvent) {
    e.preventDefault();
    setMensaje("");

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

    if (!passwordRegex.test(password)) {
      setMensaje(
        "La contraseña debe tener mínimo 8 caracteres, una mayúscula y un número.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setMensaje("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setMensaje(error.message);
        return;
      }

      setMensaje("Contraseña actualizada correctamente. Redirigiendo...");

      setTimeout(() => {
        window.location.href = "/login";
      }, 1500);
    } catch {
      setMensaje("Error al actualizar la contraseña.");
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

          <h1 className="text-2xl font-bold text-[#0F41A6]">
            Nueva contraseña
          </h1>

          <p className="text-sm text-[#0F41A6]/70 mt-2">
            Escribe y confirma tu nueva contraseña.
          </p>
        </div>

        <form onSubmit={cambiarPassword} className="space-y-4">
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Nueva contraseña"
              className="w-full border border-[#618FCE]/40 rounded-lg px-4 py-3 pr-12 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#0F41A6]"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Mínimo 8 caracteres, una mayúscula y un número.
          </p>

          <div className="relative">
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirmar contraseña"
              className="w-full border border-[#618FCE]/40 rounded-lg px-4 py-3 pr-12 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#0F41A6]"
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0540F2] hover:bg-[#0F41A6] text-white py-3 rounded-lg font-semibold transition disabled:opacity-60"
          >
            {loading ? "Actualizando..." : "Actualizar contraseña"}
          </button>
        </form>

        {mensaje && (
          <p className="mt-4 text-center text-sm text-[#0F41A6]">{mensaje}</p>
        )}
      </div>
    </div>
  );
}
