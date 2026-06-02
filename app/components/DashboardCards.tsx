type Props = {
  abiertos: number;
  enProceso: number;
  cerrados: number;
  total: number;
  urgentes: number;
  altaPrioridad: number;
  ticketsHoy: number;
};

export default function DashboardCards({
  abiertos,
  enProceso,
  cerrados,
  total,
  urgentes,
  altaPrioridad,
  ticketsHoy,
}: Props) {
  const cards = [
    {
      title: "Total de tickets",
      value: total,
      subtitle: "Registros visibles",
    },
    {
      title: "Tickets abiertos",
      value: abiertos,
      subtitle: "Pendientes de atención",
    },
    {
      title: "En proceso",
      value: enProceso,
      subtitle: "Actualmente en seguimiento",
    },
    {
      title: "Cerrados",
      value: cerrados,
      subtitle: "Atendidos correctamente",
    },
    {
      title: "Urgentes",
      value: urgentes,
      subtitle: "Prioridad urgente",
    },
    {
      title: "Alta prioridad",
      value: altaPrioridad,
      subtitle: "Requieren atención rápida",
    },
    {
      title: "Tickets de hoy",
      value: ticketsHoy,
      subtitle: "Creados durante el día",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-[#F2F2F2] rounded-xl p-4 md:p-6 shadow-lg border border-[#618FCE]/20"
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
        </div>
      ))}
    </div>
  );
}