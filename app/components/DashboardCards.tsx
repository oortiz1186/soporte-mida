type Props = {
  abiertos: number;
  enProceso: number;
  cerrados: number;
};

export default function DashboardCards({
  abiertos,
  enProceso,
  cerrados,
}: Props) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-[#F2F2F2] rounded-xl p-4 md:p-6 shadow-lg border border-[#618FCE]/20">
        <h2 className="text-lg font-semibold text-[#0F41A6]">
          Tickets Abiertos
        </h2>

        <p className="text-3xl md:text-4xl font-bold text-[#0540F2] mt-4">
          {abiertos}
        </p>
      </div>

      <div className="bg-[#F2F2F2] rounded-xl p-4 md:p-6 shadow-lg border border-[#618FCE]/20">
        <h2 className="text-lg font-semibold text-[#0F41A6]">
          En Proceso
        </h2>

        <p className="text-3xl md:text-4xl font-bold text-[#618FCE] mt-4">
          {enProceso}
        </p>
      </div>

      <div className="bg-[#F2F2F2] rounded-xl p-4 md:p-6 shadow-lg border border-[#618FCE]/20">
        <h2 className="text-lg font-semibold text-[#0F41A6]">
          Cerrados
        </h2>

        <p className="text-3xl md:text-4xl font-bold text-[#0F41A6] mt-4">
          {cerrados}
        </p>
      </div>
    </div>
  );
}