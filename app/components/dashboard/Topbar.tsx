"use client";
import { infoEmpresa } from "../config/empresa";

type TopbarProps = {
  activeSection: string;
  onMenuClick: () => void;
  systemName?: string;
  companyName?: string;
  logoUrl?: string;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
};

const sectionTitles: Record<string, string> = {
  dashboard: "Dashboard",
  tickets: "Tickets",
  "nuevo-ticket": "Nuevo Ticket",
  reportes: "Reportes",
  asesores: "Asesores",
  configuracion: "Configuración",
};

export default function Topbar({
  activeSection,
  onMenuClick,
  isSidebarCollapsed = false,
  onToggleSidebar,
  systemName,
  companyName,
  logoUrl,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-40 h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-6">
      <div className="flex items-center gap-3">
        
        <button
          type="button"
          onClick={onMenuClick}
          className="md:hidden inline-flex items-center justify-center rounded-lg border border-gray-300 px-3 py-2 text-gray-700"
        >
          ☰
        </button>

        <h2 className="text-lg font-semibold text-gray-800">
          {sectionTitles[activeSection] ?? "Dashboard"}
        </h2>
      </div>

      <div className="text-xs sm:text-sm text-gray-500 text-right">
        {infoEmpresa.nombre}
      </div>
    </header>
  );
}
