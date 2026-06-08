type Props = {
  abiertos: number;
  enProceso: number;
  cerrados: number;
  total: number;
  sinAsesor: number;
  altaPrioridad: number;
  ticketsHoy: number;
  onFilterStatus: (status: string) => void;
  onFilterPriority: (priority: string) => void;
  onClearFilters: () => void;
};

export default function DashboardCards({
  abiertos,
  enProceso,
  cerrados,
  total,
  sinAsesor,
  altaPrioridad,
  ticketsHoy,
  onFilterStatus,
  onFilterPriority,
  onClearFilters,
}: Props) {
  const cards = [
    {
      title: "Abiertos",
      icon: "📂",
      value: abiertos,
      subtitle: "Pendientes de atención",
      onClick: () => onFilterStatus("1"),
      color: "bg-blue-50 border-blue-100",
    },
    {
      title: "En proceso",
      icon: "🔄",
      value: enProceso,
      subtitle: "Actualmente en seguimiento",
      onClick: () => onFilterStatus("2"),
      color: "bg-amber-50 border-amber-100",
    },
    {
      title: "Cerrados",
      icon: "✅",
      value: cerrados,
      subtitle: "Atendidos correctamente",
      onClick: () => onFilterStatus("3"),
      color: "bg-emerald-50 border-emerald-100",
    },
    {
      title: "Sin asesor",
      icon: "⚠️",
      value: sinAsesor ?? 0,
      subtitle: "Pendientes de asignación",
      onClick: undefined,
      color: "bg-red-50 border-red-100",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
      {cards.map((card) => {
        const clickable = Boolean(card.onClick);

        return (
          <button
            key={card.title}
            type="button"
            onClick={card.onClick}
            disabled={!clickable}
            className={`text-left bg-white rounded-2xl p-5 shadow-sm border ${card.color} transition ${
              clickable
                ? "hover:-translate-y-1 hover:shadow-xl cursor-pointer"
                : "cursor-default"
            }`}
          >
            <h2 className="text-sm font-medium text-slate-500 flex items-center gap-2">
              <span className="text-base">{card.icon}</span>
              {card.title}
            </h2>

            <p className="text-3xl font-bold text-slate-900 mt-2">
              {card.value}
            </p>

            <p className="text-xs text-slate-400 mt-1">{card.subtitle}</p>
          </button>
        );
      })}
    </div>
  );
}
