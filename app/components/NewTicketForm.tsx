"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { TICKET_PRIORITIES } from "../components/config/ticketOptions";

type Props = {
  onClose: () => void;
  onCreated: () => void;
  advisorName?: string;
  advisorUserId?: string;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  advisorEmail?: string;
  advisorRole?: string;
  advisorsList?: {
    id: string;
    user_id?: string | null;
    name: string;
    email?: string | null;
    active?: boolean | null;
  }[];
};

type CatalogOption = {
  id: string;
  name: string;
};

type CatalogTable =
  | "ticket_companies"
  | "ticket_systems"
  | "ticket_contact_channels";

export default function NewTicketForm({
  onClose,
  onCreated,
  advisorName,
  advisorUserId,
  showToast,
  advisorEmail,
  advisorRole,
  advisorsList = [],
}: Props) {
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [systemContpaqi, setSystemContpaqi] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [contactChannel, setContactChannel] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [priority, setPriority] = useState("Media");
  const [saving, setSaving] = useState(false);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);

  const [assignedUserId, setAssignedUserId] = useState(advisorUserId || "");
  const [assignedAdvisorName, setAssignedAdvisorName] = useState(
    advisorName || "",
  );

  const [companies, setCompanies] = useState<CatalogOption[]>([]);
  const [systems, setSystems] = useState<CatalogOption[]>([]);
  const [contactChannels, setContactChannels] = useState<CatalogOption[]>([]);

  const [newCompanyName, setNewCompanyName] = useState("");
  const [newSystemName, setNewSystemName] = useState("");
  const [newContactChannelName, setNewContactChannelName] = useState("");

  useEffect(() => {
    cargarCatalogos();
  }, []);

  async function cargarCatalogos() {
    setLoadingCatalogs(true);

    const [companiesResult, systemsResult, channelsResult] = await Promise.all([
      supabase
        .from("ticket_companies")
        .select("id, name")
        .eq("active", true)
        .order("name", { ascending: true }),
      supabase
        .from("ticket_systems")
        .select("id, name")
        .eq("active", true)
        .order("name", { ascending: true }),
      supabase
        .from("ticket_contact_channels")
        .select("id, name")
        .eq("active", true)
        .order("name", { ascending: true }),
    ]);

    if (companiesResult.error) {
      showToast("No se pudieron cargar las empresas.", "error");
    }

    if (systemsResult.error) {
      showToast("No se pudieron cargar los sistemas.", "error");
    }

    if (channelsResult.error) {
      showToast("No se pudieron cargar los medios de contacto.", "error");
    }

    const companiesData = companiesResult.data || [];
    const systemsData = systemsResult.data || [];
    const channelsData = channelsResult.data || [];

    setCompanies(companiesData);
    setSystems(systemsData);
    setContactChannels(channelsData);

    if (!companyName && companiesData.length > 0) {
      setCompanyName(companiesData[0].name);
    }

    if (!systemContpaqi && systemsData.length > 0) {
      setSystemContpaqi(systemsData[0].name);
    }

    if (!contactChannel && channelsData.length > 0) {
      setContactChannel(channelsData[0].name);
    }

    setLoadingCatalogs(false);
  }

  async function agregarCatalogo(
    table: CatalogTable,
    value: string,
    onCreatedCatalog: (option: CatalogOption) => void,
    clearInput: () => void,
  ) {
    const cleanValue = value.trim();

    if (!cleanValue) {
      showToast("Escribe un nombre válido.", "error");
      return;
    }

    const { data: existing } = await supabase
      .from(table)
      .select("id, name")
      .ilike("name", cleanValue)
      .maybeSingle();

    if (existing) {
      onCreatedCatalog(existing);
      clearInput();
      showToast("El valor ya existía y fue seleccionado.", "info");
      return;
    }

    const { data, error } = await supabase
      .from(table)
      .insert({ name: cleanValue })
      .select("id, name")
      .single();

    if (error || !data) {
      showToast(error?.message || "No se pudo agregar al catálogo.", "error");
      return;
    }

    onCreatedCatalog(data);
    clearInput();
    showToast("Valor agregado al catálogo.", "success");
  }

  async function guardarTicket(e: React.FormEvent) {
    e.preventDefault();

    if (!companyName || !contactPerson || !systemContpaqi || !subject) {
      showToast("Completa empresa, contacto, sistema y asunto.", "error");
      return;
    }

    setSaving(true);

    const selectedAdvisor =
      advisorRole === "admin"
        ? advisorsList.find((item) => item.user_id === assignedUserId)
        : null;

    const finalUserId =
      advisorRole === "admin"
        ? selectedAdvisor?.user_id || advisorUserId || null
        : advisorUserId || null;

    const finalAdvisorName =
      advisorRole === "admin"
        ? selectedAdvisor?.name || advisorName || null
        : advisorName || null;

    const { data: createdTicket, error } = await supabase
      .from("tickets")
      .insert([
        {
          company_name: companyName.trim(),
          client_name: contactPerson.trim(),
          client_phone: clientPhone.trim() || null,
          contact_person: contactPerson.trim(),
          system_contpaqi: systemContpaqi.trim(),
          subject: subject.trim(),
          description: description.trim() || subject.trim(),
          contact_channel: contactChannel,
          priority,
          status_id: 1,
          user_id: finalUserId,
          assigned_by: finalAdvisorName,
          start_time: new Date().toTimeString().slice(0, 8),
          client_email: clientEmail.trim() || null,
        },
      ])
      .select()
      .single();

    setSaving(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    if (createdTicket) {
      await supabase.from("ticket_activity").insert([
        {
          ticket_id: createdTicket.id,
          ticket_number: createdTicket.ticket_number || null,
          activity_type: finalAdvisorName
            ? "ticket_assigned"
            : "ticket_created_unassigned",
          description: finalAdvisorName
            ? `Ticket asignado inicialmente a ${finalAdvisorName}`
            : "Ticket creado sin asesor asignado",
          advisor_name: advisorName || null,
          user_id: advisorUserId || null,
        },
      ]);
    }

    if (clientEmail.trim()) {
      await fetch("/api/tickets/send-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "created",
          email: clientEmail.trim(),
          ticketNumber: createdTicket?.ticket_number || createdTicket?.id,
          companyName: companyName.trim(),
          contactName: contactPerson.trim(),
          subject: subject.trim(),
          description: description.trim() || subject.trim(),
          system: systemContpaqi.trim(),
          priority,
          advisorName: advisorName || "Asesor MIDA",
          advisorEmail: advisorEmail || "",
        }),
      });
    }

    onCreated();
    onClose();
  }

  function addOrReplaceOption(
    list: CatalogOption[],
    option: CatalogOption,
  ): CatalogOption[] {
    const exists = list.some((item) => item.id === option.id);

    if (exists) {
      return list.map((item) => (item.id === option.id ? option : item));
    }

    return [...list, option].sort((a, b) => a.name.localeCompare(b.name));
  }

  const inputClass =
    "w-full border border-[#618FCE]/40 rounded-lg p-3 text-[#0F41A6] bg-white outline-none focus:ring-2 focus:ring-[#0540F2]";
  const labelClass = "block text-sm font-semibold text-[#0F41A6] mb-1";
  const smallButtonClass =
    "bg-[#0F41A6] hover:bg-[#0540F2] text-white px-4 py-3 rounded-lg font-semibold transition disabled:opacity-60";

  return (
    <div className="bg-[#F2F2F2] rounded-xl shadow-lg p-6 mt-6 border border-[#618FCE]/20">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#0F41A6]">Nuevo Ticket</h2>
        <p className="text-sm text-[#0F41A6]/70">
          Registra la solicitud inicial del cliente.
        </p>
      </div>

      <form onSubmit={guardarTicket} className="space-y-6">
        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Datos del cliente</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Empresa *</label>
              <select
                className={inputClass}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={loadingCatalogs}
              >
                <option value="">Selecciona una empresa</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.name}>
                    {company.name}
                  </option>
                ))}
              </select>

              <div className="mt-2 flex items-center gap-2">
                <input
                  className={`${inputClass} h-10 text-sm py-2`}
                  placeholder="Nueva empresa"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                />
                <button
                  type="button"
                  className="h-10 shrink-0 bg-[#0F41A6] hover:bg-[#0540F2] text-white px-3 rounded-lg text-sm font-semibold transition disabled:opacity-60"
                  onClick={() =>
                    agregarCatalogo(
                      "ticket_companies",
                      newCompanyName,
                      (option) => {
                        setCompanies((current) =>
                          addOrReplaceOption(current, option),
                        );
                        setCompanyName(option.name);
                      },
                      () => setNewCompanyName(""),
                    )
                  }
                >
                  + Agregar
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>Contacto *</label>
              <input
                className={inputClass}
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Teléfono</label>
              <input
                className={inputClass}
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Correo electrónico</label>
              <input
                type="email"
                className={inputClass}
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Medio de contacto</label>
              <select
                className={inputClass}
                value={contactChannel}
                onChange={(e) => setContactChannel(e.target.value)}
                disabled={loadingCatalogs}
              >
                <option value="">Selecciona un medio</option>
                {contactChannels.map((channel) => (
                  <option key={channel.id} value={channel.name}>
                    {channel.name}
                  </option>
                ))}
              </select>

              <div className="mt-2 flex items-center gap-2">
                <input
                  className={`${inputClass} h-10 text-sm py-2`}
                  placeholder="Nuevo medio"
                  value={newContactChannelName}
                  onChange={(e) => setNewContactChannelName(e.target.value)}
                />
                <button
                  type="button"
                  className="h-10 shrink-0 bg-[#0F41A6] hover:bg-[#0540F2] text-white px-3 rounded-lg text-sm font-semibold transition disabled:opacity-60"
                  onClick={() =>
                    agregarCatalogo(
                      "ticket_contact_channels",
                      newContactChannelName,
                      (option) => {
                        setContactChannels((current) =>
                          addOrReplaceOption(current, option),
                        );
                        setContactChannel(option.name);
                      },
                      () => setNewContactChannelName(""),
                    )
                  }
                >
                  + Agregar
                </button>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Datos del soporte</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Sistema *</label>
              <select
                className={inputClass}
                value={systemContpaqi}
                onChange={(e) => setSystemContpaqi(e.target.value)}
                disabled={loadingCatalogs}
              >
                <option value="">Selecciona un sistema</option>
                {systems.map((system) => (
                  <option key={system.id} value={system.name}>
                    {system.name}
                  </option>
                ))}
              </select>

              <div className="mt-2 flex items-center gap-2">
                <input
                  className={inputClass}
                  placeholder="Nuevo sistema"
                  value={newSystemName}
                  onChange={(e) => setNewSystemName(e.target.value)}
                />
                <button
                  type="button"
                  className="h-10 shrink-0 bg-[#0F41A6] hover:bg-[#0540F2] text-white px-3 rounded-lg text-sm font-semibold transition disabled:opacity-60"
                  onClick={() =>
                    agregarCatalogo(
                      "ticket_systems",
                      newSystemName,
                      (option) => {
                        setSystems((current) =>
                          addOrReplaceOption(current, option),
                        );
                        setSystemContpaqi(option.name);
                      },
                      () => setNewSystemName(""),
                    )
                  }
                >
                  + Agregar
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>Asunto *</label>
              <input
                className={`${inputClass} h-10 text-sm py-2`}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Prioridad</label>
              <select
                className={inputClass}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>

              {advisorRole === "admin" && (
                <div>
                  <label className={labelClass}>Asignar asesor</label>

                  <select
                    value={assignedUserId}
                    onChange={(e) => {
                      const userId = e.target.value;

                      setAssignedUserId(userId);

                      const selected = advisorsList.find(
                        (item) => item.user_id === userId,
                      );

                      setAssignedAdvisorName(selected?.name || "");
                    }}
                    className={inputClass}
                  >
                    <option value="">Sin asignar</option>

                    {advisorsList
                      .filter((item) => item.active !== false && item.user_id)
                      .map((item) => (
                        <option key={item.id} value={item.user_id || ""}>
                          {item.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Descripción</h3>

          <textarea
            className={inputClass}
            placeholder="Describe brevemente el problema o solicitud"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </section>

        <div className="flex flex-col md:flex-row gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-3 rounded-lg font-semibold transition disabled:opacity-60 w-full md:w-auto"
          >
            {saving ? "Guardando..." : "Guardar Ticket"}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="bg-white text-[#0F41A6] border border-[#618FCE]/40 px-5 py-3 rounded-lg font-semibold w-full md:w-auto"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
