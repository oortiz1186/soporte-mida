type NavbarProps = {
  advisorName: string;
  onLogout: () => void;
};

export default function Navbar({
  advisorName,
  onLogout,
}: NavbarProps) {
  return (
    <div className="bg-white rounded-xl p-4 shadow border border-gray-200">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img
            src="/logo-mida.svg"
            alt="MIDA"
            className="h-10 w-auto"
          />

          <div>
            <h2 className="font-semibold text-lg text-[#0F41A6]">
              Bienvenido
            </h2>

            <p className="text-sm text-gray-500">
              {advisorName}
            </p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          Salir
        </button>
      </div>
    </div>
  );
}