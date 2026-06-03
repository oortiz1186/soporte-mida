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
    {
      label: "Baja",
      value: baja,
      icon: "🟢",
      className: "bg-green-50 border-green-200",
    },
    {
      label: "Media",
      value: media,
      icon: "🟡",
      className: "bg-yellow-50 border-yellow-200",
    },
    {
      label: "Alta",
      value: alta,
      icon: "🟠",
      className: "bg-orange-50 border-orange-200",
    },
    {
      label: "Urgente",
      value: urgente,
      icon: "🔴",
      className: "bg-red-50 border-red-200",
    },
  ];

  return (
    <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 border border-[#618FCE]/20">
      <h2 className="text-xl font-bold text-[#0F41A6] mb-4">
        Tickets por prioridad
      </h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {items.map((item) => (
          <div
            key={item.label}
            className={`rounded-xl border p-4 ${item.className}`}
          >
            <p className="text-sm text-[#0F41A6]/70">
              {item.icon} {item.label}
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