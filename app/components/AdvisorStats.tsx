type AdvisorStat = {
  name: string;
  total: number;
};

type Props = {
  advisors: AdvisorStat[];
};

export default function AdvisorStats({ advisors }: Props) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 border border-slate-200 mt-6 min-h-0">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xl font-bold text-[#0F41A6]">
            Tickets por asesor
          </h2>
          <p className="text-sm text-slate-500 mt-1">Carga actual de trabajo</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {advisors.map((advisor) => (
          <div
            key={advisor.name}
            className="bg-slate-50 rounded-xl border border-slate-200 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">
                  {advisor.name}
                </p>
                <p className="text-xs text-slate-400 mt-1">Tickets asignados</p>
              </div>

              <div className="shrink-0 h-10 w-10 rounded-full bg-[#0540F2] text-white flex items-center justify-center font-bold">
                {advisor.total}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
