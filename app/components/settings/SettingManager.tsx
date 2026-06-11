"use client";

import { useState } from "react";
import CatalogsManager from "./CatalogsManager";
import SystemSettings from "./SystemSettings";

type Props = {
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  onSessionTimeoutChange?: (hours: number) => void;
};

export default function SettingsManager({
  showToast,
  onSessionTimeoutChange,
}: Props) {
  const [activeBlock, setActiveBlock] = useState<"catalogs" | "system">(
    "catalogs"
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm p-5 border border-slate-200">
        <h2 className="text-xl font-bold text-[#0F41A6]">Configuración</h2>
        <p className="text-sm text-slate-500">
          Administra los catálogos y ajustes generales del sistema.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3 h-fit">
          <button
            type="button"
            onClick={() => setActiveBlock("catalogs")}
            className={`w-full text-left px-4 py-3 rounded-xl transition ${
              activeBlock === "catalogs"
                ? "bg-[#0540F2] text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
            }`}
          >
            <p className="font-semibold">Catálogos</p>
            <p
              className={`text-xs ${
                activeBlock === "catalogs" ? "text-white/80" : "text-slate-400"
              }`}
            >
              Empresas, sistemas y medios.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveBlock("system")}
            className={`w-full text-left px-4 py-3 rounded-xl transition mt-2 ${
              activeBlock === "system"
                ? "bg-[#0540F2] text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
            }`}
          >
            <p className="font-semibold">Sistema</p>
            <p
              className={`text-xs ${
                activeBlock === "system" ? "text-white/80" : "text-slate-400"
              }`}
            >
              Seguridad y operación.
            </p>
          </button>
        </div>

        <div>
          {activeBlock === "catalogs" && (
            <CatalogsManager showToast={showToast} hideHeader />
          )}

          {activeBlock === "system" && (
            <SystemSettings
              showToast={showToast}
              onSessionTimeoutChange={onSessionTimeoutChange}
            />
          )}
        </div>
      </div>
    </div>
  );
}