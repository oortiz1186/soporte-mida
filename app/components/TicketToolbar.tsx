type Props = {
  onNewTicket: () => void;
  onRefresh: () => void;
};

export default function TicketToolbar({ onNewTicket, onRefresh }: Props) {
  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-4 mt-6 border border-[#618FCE]/20 flex flex-col md:flex-row gap-4 justify-between items-center">
      <div>
        <h2 className="text-lg font-bold text-[#0F41A6]">Mesa de soporte</h2>
        <p className="text-sm text-[#0F41A6]/70">
          Administra y da seguimiento a los tickets de MIDA.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onRefresh}
          className="bg-white text-[#0F41A6] border border-[#618FCE]/40 hover:bg-[#F2F2F2] px-4 py-2 rounded-lg font-semibold transition w-full md:w-auto"
        >
          Actualizar
        </button>

        <button
          onClick={onNewTicket}
          className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-4 py-2 rounded-lg font-semibold transition w-full md:w-auto"
        >
          + Nuevo Ticket
        </button>
      </div>
    </div>
  );
}