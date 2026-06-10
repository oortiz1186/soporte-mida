export const TICKET_PRIORITIES = [
  "Baja",
  "Media",
  "Alta",
  "Urgente",
] as const;

export const CONTACT_CHANNELS = [
  "WhatsApp",
  "Teléfono",
  "Correo",
  "Presencial",
  "Remoto",
] as const;

export const TICKET_STATUS = [
  { id: 1, label: "Abierto" },
  { id: 2, label: "En proceso" },
  { id: 3, label: "Cerrado" },
] as const;

export function getTicketStatusLabel(statusId?: number | null) {
  return TICKET_STATUS.find((status) => status.id === statusId)?.label || "Sin estatus";
}