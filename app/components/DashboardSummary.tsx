type Props = {
  totalTickets: number;
  ticketsHoy: number;
  abiertos: number;
  cerrados: number;
  altaPrioridad: number;
  urgentes: number;
};

export default function DashboardSummary({
  totalTickets,
  ticketsHoy,
  abiertos,
  cerrados,
  altaPrioridad,
  urgentes,
}: Props) {
  const porcentajeCerrados =
    totalTickets > 0 ? Math.round((cerrados / totalTickets) * 100) : 0;

  const porcentajeAbiertos =
    totalTickets > 0 ? Math.round((abiertos / totalTickets) * 100) : 0;

  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 border border-slate-200 h-full">
      <h2 className="text-xl font-bold text-[#0F41A6] mb-1">
        Resumen ejecutivo
      </h2>

      <p className="text-sm text-slate-500 mb-5">
        Estado general de la operación
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Tickets totales</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {totalTickets}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Creados hoy</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {ticketsHoy}
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
          <p className="text-xs text-blue-700">Abiertos</p>
          <p className="text-2xl font-bold text-blue-900 mt-1">
            {porcentajeAbiertos}%
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4">
          <p className="text-xs text-emerald-700">Cerrados</p>
          <p className="text-2xl font-bold text-emerald-900 mt-1">
            {porcentajeCerrados}%
          </p>
        </div>

        <div className="rounded-xl bg-orange-50 border border-orange-100 p-4">
          <p className="text-xs text-orange-700">Alta prioridad</p>
          <p className="text-2xl font-bold text-orange-900 mt-1">
            {altaPrioridad}
          </p>
        </div>

        <div className="rounded-xl bg-red-50 border border-red-100 p-4">
          <p className="text-xs text-red-700">Urgentes</p>
          <p className="text-2xl font-bold text-red-900 mt-1">{urgentes}</p>
        </div>
      </div>
    </div>
  );
}