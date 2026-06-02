type Props = {
  onClick: () => void;
};

export default function NewTicketButton({ onClick }: Props) {
  return (
    <div className="flex justify-end my-6">
      <button
        onClick={onClick}
        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg font-semibold w-full md:w-auto"
      >
        + Nuevo TicketAA
      </button>
    </div>
  );
}