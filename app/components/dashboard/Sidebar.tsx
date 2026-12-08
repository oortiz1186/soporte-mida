"use client";

import { useState } from "react";
import { infoEmpresa } from "../config/empresa";
import UserMenu from "@/app/components/UserMenu";
import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Tags,
  UserCog,
} from "lucide-react";

type SidebarProps = {
  activeSection: string;
  onSectionChange: (section: string) => void;
  isOpen: boolean;
  onClose: () => void;
  userRole?: string;
  advisorName?: string;
  onLogout: () => void;
  systemName?: string;
  companyName?: string;
  logoUrl?: string;
  onChangePassword: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
};

const menuItems = [
  { label: "Dashboard", key: "dashboard", icon: LayoutDashboard },
  { label: "Tickets", key: "tickets", icon: ClipboardList },
  { label: "Mis seguimientos", key: "my-followups", adminOrSupport: true, icon: ClipboardList },
  { label: "Seguimientos", key: "followups", adminOnly: true, icon: ClipboardList },
  { label: "Reportes", key: "reportes", icon: BarChart3 },
  { label: "Asesores", key: "asesores", adminOnly: true, icon: UserCog },
  {
    label: "Configuración",
    key: "configuracion",
    adminOrSupport: true,
    icon: Settings,
    children: [
      {
        label: "Catálogos",
        key: "catalogos",
        icon: Tags,
        adminOrSupport: true,
      },
      { label: "Sistema", key: "sistema", icon: Settings, adminOnly: true },
    ],
  },
];

export default function Sidebar({
  activeSection,
  onSectionChange,
  isOpen,
  onClose,
  userRole,
  advisorName,
  onLogout,
  systemName,
  companyName,
  logoUrl,
  onChangePassword,
  isCollapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(
    activeSection === "catalogos" || activeSection === "sistema"
      ? "configuracion"
      : null,
  );
  const finalLogoUrl = logoUrl || infoEmpresa.logoSvg;
  const finalSystemName = systemName || infoEmpresa.nombreSistemaSoporte;
  const finalCompanyName = companyName || infoEmpresa.legal;
  const isAdmin = userRole === "admin";
  const isSupport = userRole === "soporte";

  const visibleMenuItems = menuItems
    .filter((item) => {
      if (item.adminOnly) return isAdmin;
      if (item.adminOrSupport) return isAdmin || isSupport;
      return true;
    })
    .map((item) => {
      if (!("children" in item) || !item.children) return item;

      return {
        ...item,
        children: item.children.filter((child) => {
          if (child.adminOnly) return isAdmin;
          if (child.adminOrSupport) return isAdmin || isSupport;
          return true;
        }),
      };
    });
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
    fixed md:static
    top-0 left-0 z-50
    ${isCollapsed ? "md:w-20" : "w-64 md:w-64"}
    min-h-screen
    bg-white border-r border-gray-200
    ${isCollapsed ? "overflow-visible" : "overflow-hidden"}
    flex flex-col
    overflow-hidden
    transform transition-all duration-300
    ${isOpen ? "translate-x-0" : "-translate-x-full"}
    md:translate-x-0
        `}
      >
        {isCollapsed ? (
          <div className="border-b p-3 flex justify-center">
            <img
              src={infoEmpresa.logoSidebarCollapsed}
              alt={finalCompanyName}
              className="h-10 w-10 object-contain"
            />
          </div>
        ) : (
          <div className="p-5 border-b">
            <div className="flex justify-center mb-4">
              <img
                src={finalLogoUrl}
                alt={finalCompanyName}
                className="h-12 w-auto max-w-[160px]"
              />
            </div>

            <div className="text-center">
              <h1 className="text-lg font-bold text-[#0F41A6]">
                {finalSystemName}
              </h1>

              <p className="text-sm text-gray-500">Panel administrativo</p>
            </div>

            <div className="mt-5 rounded-xl bg-blue-50 border border-blue-100 p-3">
              <p className="text-xs text-gray-500">Asesor</p>

              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#0F41A6] truncate">
                  {advisorName || infoEmpresa.asesorPredeterminado}
                </p>

                <UserMenu
                  onChangePassword={onChangePassword}
                  onLogout={onLogout}
                />
              </div>
            </div>
          </div>
        )}

        <nav className={`flex-1 p-4 space-y-2 ${isCollapsed ? "px-3" : ""}`}>
          {visibleMenuItems.map((item) => {
            const hasChildren = "children" in item && item.children;
            const Icon = item.icon;
            const isConfigActive =
              item.key === "configuracion" &&
              (activeSection === "catalogos" || activeSection === "sistema");

            const isActive = activeSection === item.key || isConfigActive;

            if (isCollapsed) {
              if (hasChildren) {
                return (
                  <div key={item.key} className="space-y-2">
                    <div className="relative group">
                      <button
                        type="button"
                        onClick={() => onSectionChange("catalogos")}
                        className={`flex h-11 w-full items-center justify-center rounded-xl transition ${
                          activeSection === "catalogos"
                            ? "bg-[#0540F2] text-white shadow"
                            : "text-gray-600 hover:bg-blue-50 hover:text-[#0540F2]"
                        }`}
                      >
                        <Tags size={21} />
                      </button>

                      <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        Catálogos
                      </div>
                    </div>

                    <div className="relative group">
                      <button
                        type="button"
                        onClick={() => onSectionChange("sistema")}
                        className={`flex h-11 w-full items-center justify-center rounded-xl transition ${
                          activeSection === "sistema"
                            ? "bg-[#0540F2] text-white shadow"
                            : "text-gray-600 hover:bg-blue-50 hover:text-[#0540F2]"
                        }`}
                      >
                        <Settings size={21} />
                      </button>

                      <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        Sistema
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={item.key} className="relative group">
                  <button
                    type="button"
                    onClick={() => onSectionChange(item.key)}
                    className={`flex h-11 w-full items-center justify-center rounded-xl transition ${
                      isActive
                        ? "bg-[#0540F2] text-white shadow"
                        : "text-gray-600 hover:bg-blue-50 hover:text-[#0540F2]"
                    }`}
                  >
                    <Icon size={21} />
                  </button>

                  <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                    {item.label}
                  </div>
                </div>
              );
            }

            if (hasChildren) {
              return (
                <div key={item.key} className="space-y-1">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu(openMenu === item.key ? null : item.key)
                    }
                    className={`
                      w-full text-left
                      px-4 py-3
                      rounded-xl
                      transition-all
                      font-medium
                      flex items-center justify-between
                      ${
                        isActive
                          ? "bg-[#0540F2] text-white shadow"
                          : "text-gray-600 hover:bg-blue-50 hover:text-[#0540F2]"
                      }
                    `}
                  >
                    <span>{item.label}</span>
                    <span>{openMenu === item.key ? "▾" : "▸"}</span>
                  </button>

                  {openMenu === item.key && (
                    <div className="ml-3 space-y-1 border-l border-blue-100 pl-3">
                      {item.children.map((child) => {
                        const isChildActive = activeSection === child.key;

                        return (
                          <button
                            key={child.key}
                            type="button"
                            onClick={() => onSectionChange(child.key)}
                            className={`
                              w-full text-left
                              px-4 py-2.5
                              rounded-lg
                              text-sm
                              transition-all
                              font-medium
                              ${
                                isChildActive
                                  ? "bg-blue-50 text-[#0540F2]"
                                  : "text-gray-500 hover:bg-blue-50 hover:text-[#0540F2]"
                              }
                            `}
                          >
                            {child.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSectionChange(item.key)}
                title={item.label}
                className={`
                  w-full text-left
                  px-4 py-3
                  rounded-xl
                  transition-all
                  font-medium
                  ${
                    isActive
                      ? "bg-[#0540F2] text-white shadow"
                      : "text-gray-600 hover:bg-blue-50 hover:text-[#0540F2]"
                  }
                `}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div
          className={`hidden md:flex mt-auto border-t border-gray-200 p-4 ${isCollapsed ? "justify-center" : "justify-end"}`}
        >
          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-[#0F41A6] shadow-sm hover:bg-blue-50 transition"
            title={isCollapsed ? "Mostrar sidebar" : "Ocultar sidebar"}
          >
            {isCollapsed ? (
              <PanelLeftOpen size={22} />
            ) : (
              <PanelLeftClose size={22} />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
