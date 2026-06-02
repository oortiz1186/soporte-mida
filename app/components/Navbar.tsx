type NavbarProps = {
  advisorName: string;
  onLogout: () => void;
};

export default function Navbar({ advisorName, onLogout }: NavbarProps) {
  return (
    <div className="bg-[#F2F2F2] text-[#0F41A6] rounded-xl p-4 md:p-5 shadow-lg mb-6 border border-[#618FCE]/20">
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <img src="/logo-mida.svg" alt="MIDA" className="h-10 w-auto" />

        <div>
          <h1 className="text-xl font-bold">Soporte MIDA</h1>
          <p className="text-sm text-[#0F41A6]/70">Asesor: {advisorName}</p>
        </div>
      </div>

      <div className="mt-4 md:mt-0">
        <button
          onClick={onLogout}
          className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-4 py-2 rounded-lg font-semibold transition w-full md:w-auto"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
