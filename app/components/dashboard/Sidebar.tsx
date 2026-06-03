"use client";

type SidebarProps = {
  activeSection: string;
  onSectionChange: (section: string) => void;
};

const menuItems = [
  { label: "Dashboard", key: "dashboard" },
  { label: "Tickets", key: "tickets" },
  { label: "Nuevo Ticket", key: "nuevo-ticket" },
  { label: "Reportes", key: "reportes" },
  { label: "Asesores", key: "asesores" },
  { label: "Configuración", key: "configuracion" },
];

export default function Sidebar({
  activeSection,
  onSectionChange,
}: SidebarProps) {
  return (
    <aside className="hidden md:flex w-64 min-h-screen bg-white border-r border-gray-200 flex-col">
      <div className="p-6 border-b">
        <h1 className="text-2xl font-bold text-[#0F41A6]">
          Soporte MIDA
        </h1>

        <p className="text-sm text-gray-500">
          Panel administrativo
        </p>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const isActive = activeSection === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSectionChange(item.key)}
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
    </aside>
  );
}