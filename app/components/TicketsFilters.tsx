import ExportTicketsButton from "./ExportTicketsButton";

type Advisor = {
  id: string;
  name: string;
};

type Props = {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  ticketView: string;
  setTicketView: (value: string) => void;
  advisorFilter: string;
  setAdvisorFilter: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  priorityFilter: string;
  setPriorityFilter: (value: string) => void;
  advisorsList: Advisor[];
  advisorRole?: string;
  ticketsCount: number;
  filteredTicketsCount: number;
  filteredTickets: any[];
};

export default function TicketsFilters({
  searchTerm,
  setSearchTerm,
  ticketView,
  setTicketView,
  advisorFilter,
  setAdvisorFilter,
  statusFilter,
  setStatusFilter,
  priorityFilter,
  setPriorityFilter,
  advisorsList,
  advisorRole,
  ticketsCount,
  filteredTicketsCount,
  filteredTickets,
}: Props) {
  function clearFilters() {
    setSearchTerm("");
    setStatusFilter("todos");
    setPriorityFilter("todas");
    setTicketView("todos");
    setAdvisorFilter("todos");
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-4 md:p-5 border border-slate-200">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F41A6]">Filtros</h2>
          <p className="text-sm text-slate-500">
            Busca por folio, empresa, contacto o asunto.
          </p>
        </div>

        <div className="text-sm font-semibold text-[#0F41A6] bg-blue-50 px-3 py-2 rounded-xl">
          Mostrando {filteredTicketsCount} de {ticketsCount}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <input
          type="text"
          placeholder="Buscar ticket..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="lg:col-span-3 w-full border border-slate-200 rounded-xl px-3 py-3 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
        />

        {advisorRole === "admin" && (
          <select
            value={ticketView}
            onChange={(e) => {
              setTicketView(e.target.value);
              setAdvisorFilter("todos");
            }}
            className="lg:col-span-2 w-full border border-slate-200 rounded-xl px-3 py-3 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
          >
            <option value="todos">Todos los tickets</option>
            <option value="mios">Mis tickets</option>
          </select>
        )}

        {advisorRole === "admin" && (
          <select
            value={advisorFilter}
            onChange={(e) => {
              setAdvisorFilter(e.target.value);
              setTicketView("todos");
            }}
            className="lg:col-span-2 w-full border border-slate-200 rounded-xl px-3 py-3 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
          >
            <option value="todos">Todos los asesores</option>
            {advisorsList.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="lg:col-span-2 w-full border border-slate-200 rounded-xl px-3 py-3 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
        >
          <option value="todos">Todos los estatus</option>
          <option value="1">Abiertos</option>
          <option value="2">En proceso</option>
          <option value="3">Cerrados</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="lg:col-span-2 w-full border border-slate-200 rounded-xl px-3 py-3 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
        >
          <option value="todas">Todas las prioridades</option>
          <option value="Baja">Baja</option>
          <option value="Media">Media</option>
          <option value="Alta">Alta</option>
          <option value="Urgente">Urgente</option>
        </select>

        <div className="lg:col-span-1 flex gap-2">
          <button
            type="button"
            onClick={clearFilters}
            className="w-full bg-white text-[#0F41A6] border border-slate-200 hover:bg-slate-50 px-4 py-3 rounded-xl font-semibold transition"
          >
            Limpiar
          </button>
        </div>
      </div>

      <div className="mt-3">
        <ExportTicketsButton tickets={filteredTickets} />
      </div>
    </div>
  );
}
