type Props = {
  baja: number;
  media: number;
  alta: number;
  urgente: number;
};

export default function PriorityStats({
  baja,
  media,
  alta,
  urgente,
}: Props) {
  const items = [
    { label: "Baja", value: baja },
    { label: "Media", value: media },
    { label: "Alta", value: alta },
    { label: "Urgente", value: urgente },
  ];

  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-4 md:p-6 mt-6 border border-[#618FCE]/20">
      <h2 className="text-xl font-bold text-[#0F41A6] mb-4">
        Tickets por prioridad
      </h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {items.map((item) => (
          <div
            key={item.label}
            className="bg-white rounded-xl border border-[#618FCE]/20 p-4"
          >
            <p className="text-sm text-[#0F41A6]/70">
              {item.label}
            </p>

            <p className="text-3xl font-bold text-[#0540F2] mt-2">
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}