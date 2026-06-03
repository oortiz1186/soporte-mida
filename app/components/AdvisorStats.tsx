type AdvisorStat = {
  name: string;
  total: number;
};

type Props = {
  advisors: AdvisorStat[];
};

export default function AdvisorStats({ advisors }: Props) {
  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-4 md:p-6 mt-6 border border-[#618FCE]/20">
      <h2 className="text-xl font-bold text-[#0F41A6] mb-4">
        Tickets por asesor
      </h2>

      <div className="space-y-3">
        {advisors.map((advisor) => (
          <div
            key={advisor.name}
            className="flex justify-between items-center bg-white rounded-lg border border-[#618FCE]/20 p-3"
          >
            <span className="font-medium text-[#0F41A6]">
              {advisor.name}
            </span>

            <span className="bg-[#0540F2] text-white px-3 py-1 rounded-full text-sm font-semibold">
              {advisor.total}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}