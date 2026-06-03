type Props = {
  abiertos: number;
  enProceso: number;
  cerrados: number;
  total: number;
  urgentes: number;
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
  urgentes,
  altaPrioridad,
  ticketsHoy,
  onFilterStatus,
  onFilterPriority,
  onClearFilters,
}: Props) {
  const cards = [
    {
      title: "Total de tickets",
      value: total,
      subtitle: "Registros visibles",
      onClick: onClearFilters,
    },
    {
      title: "Tickets abiertos",
      value: abiertos,
      subtitle: "Pendientes de atención",
      onClick: () => onFilterStatus("1"),
    },
    {
      title: "En proceso",
      value: enProceso,
      subtitle: "Actualmente en seguimiento",
      onClick: () => onFilterStatus("2"),
    },
    {
      title: "Cerrados",
      value: cerrados,
      subtitle: "Atendidos correctamente",
      onClick: () => onFilterStatus("3"),
    },
    {
      title: "Urgentes",
      value: urgentes,
      subtitle: "Prioridad urgente",
      onClick: () => onFilterPriority("Urgente"),
    },
    {
      title: "Alta prioridad",
      value: altaPrioridad,
      subtitle: "Requieren atención rápida",
      onClick: () => onFilterPriority("Alta"),
    },
    {
      title: "Tickets de hoy",
      value: ticketsHoy,
      subtitle: "Creados durante el día",
      onClick: undefined,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
      {cards.map((card) => {
        const clickable = Boolean(card.onClick);

        return (
          <button
            key={card.title}
            type="button"
            onClick={card.onClick}
            disabled={!clickable}
            className={`text-left bg-[#F2F2F2] rounded-xl p-4 md:p-6 shadow-lg border border-[#618FCE]/20 transition ${
              clickable
                ? "hover:-translate-y-1 hover:shadow-xl cursor-pointer"
                : "cursor-default"
            }`}
          >
            <h2 className="text-sm md:text-base font-semibold text-[#0F41A6]">
              {card.title}
            </h2>

            <p className="text-3xl md:text-4xl font-bold text-[#0540F2] mt-3">
              {card.value}
            </p>

            <p className="text-xs md:text-sm text-[#0F41A6]/60 mt-2">
              {card.subtitle}
            </p>
          </button>
        );
      })}
    </div>
  );
}