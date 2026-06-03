"use client";

export default function Topbar() {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-6">
      <h2 className="text-lg font-semibold text-gray-800">Dashboard</h2>

      <span className="text-sm text-gray-500">
        MIDA Soluciones
      </span>
    </header>
  );
}