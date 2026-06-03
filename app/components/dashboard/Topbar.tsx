"use client";

type TopbarProps = {
  onMenuClick: () => void;
};

export default function Topbar({ onMenuClick }: TopbarProps) {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="md:hidden inline-flex items-center justify-center rounded-lg border border-gray-300 px-3 py-2 text-gray-700"
        >
          ☰
        </button>

        <h2 className="text-lg font-semibold text-gray-800">
          Dashboard
        </h2>
      </div>

      <div className="text-sm text-gray-500">
        MIDA Soluciones
      </div>
    </header>
  );
}