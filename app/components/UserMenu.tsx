"use client";

import { useState } from "react";
import { MoreVertical, KeyRound, LogOut, ChevronDown } from "lucide-react";

type UserMenuProps = {
  onChangePassword?: () => void;
  onLogout?: () => void;
};

export default function UserMenu({
  onChangePassword,
  onLogout,
}: UserMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="
    flex items-center
justify-center
h-8 w-8
rounded-md
border border-blue-200
bg-white
text-[#0F41A6]
hover:bg-blue-50
transition-colors
  "
        title="Opciones de usuario"
      >
        <ChevronDown
          size={18}
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onChangePassword?.();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
          >
            <KeyRound size={16} />
            Cambiar contraseña
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
