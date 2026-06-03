"use client";

type SidebarProps = {
  activeSection: string;
  onSectionChange: (section: string) => void;
  isOpen: boolean;
  onClose: () => void;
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
  isOpen,
  onClose,
}: SidebarProps) {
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
          w-64 min-h-screen
          bg-white border-r border-gray-200
          flex flex-col
          transform transition-transform duration-300
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        <div className="p-6 border-b flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#0F41A6]">
              Soporte MIDA
            </h1>

            <p className="text-sm text-gray-500">
              Panel administrativo
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="md:hidden text-gray-500 text-xl"
          >
            ×
          </button>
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
    </>
  );
}