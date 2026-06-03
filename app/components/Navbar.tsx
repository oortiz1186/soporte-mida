type NavbarProps = {
  advisorName: string;
  onLogout: () => void;
};

export default function Navbar({ advisorName, onLogout }: NavbarProps) {
  return (
    <div className="bg-white rounded-xl p-4 shadow border border-gray-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-semibold text-lg text-[#0F41A6]">
            Bienvenido, {advisorName}
          </h2>

          <p className="text-sm text-gray-500">
            Panel de soporte y seguimiento de tickets
          </p>
        </div>

        <button
          onClick={onLogout}
          className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}