"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { TICKET_PRIORITIES } from "../components/config/ticketOptions";
import { formatPhone, normalizeText } from "../utils/inputFormatters";
import CompanyCreateModal, {
  CreatedCompanyContact,
} from "./catalogs/CompanyCreateModal";
import ContactAssignmentModal, {
  AssignedCompanyContact,
} from "./catalogs/ContactAssignmentModal";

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
    is_primary?: boolean;
  }[];
};
type CompanyContact = {
  id: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  birthday?: string | null;
  position?: string | null;
  rfc?: string | null;
  active?: boolean | null;
  email_1?: string | null;
  email_2?: string | null;
  email_3?: string | null;
  is_primary?: boolean;
};

type CatalogOption = {
  id: string;
  name: string;
  parent_company_id?: string | null;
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
  const [clientEmail2, setClientEmail2] = useState("");
  const [clientEmail3, setClientEmail3] = useState("");
  const [priority, setPriority] = useState("Media");
  const [saving, setSaving] = useState(false);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);

  const [assignedUserId, setAssignedUserId] = useState(advisorUserId || "");
  const [assignedAdvisorName, setAssignedAdvisorName] = useState(
    advisorName || "",
  );
  const [showCompanyCreateModal, setShowCompanyCreateModal] = useState(false);
  const [showContactAssignmentModal, setShowContactAssignmentModal] =
    useState(false);

  const [companies, setCompanies] = useState<CatalogOption[]>([]);
  const [systems, setSystems] = useState<CatalogOption[]>([]);
  const [contactChannels, setContactChannels] = useState<CatalogOption[]>([]);
  const [companyContacts, setCompanyContacts] = useState<CompanyContact[]>([]);
  const [selectedContactId, setSelectedContactId] = useState("");
  const [loadingCompanyContacts, setLoadingCompanyContacts] = useState(false);

  const [openCatalog, setOpenCatalog] = useState<
    "company" | "system" | "channel" | null
  >(null);

  async function cargarTodasLasEmpresasActivas() {
    const pageSize = 1000;
    let from = 0;
    let allCompanies: CatalogOption[] = [];

    while (true) {
      const { data, error } = await supabase
        .from("ticket_companies")
        .select("id, name, parent_company_id")
        .eq("active", true)
        .order("name", { ascending: true })
        .range(from, from + pageSize - 1);

      if (error) {
        return { data: allCompanies, error };
      }

      const batch = data || [];
      allCompanies = [...allCompanies, ...batch];

      if (batch.length < pageSize) break;

      from += pageSize;
    }

    return { data: allCompanies, error: null };
  }

  async function cargarCatalogos() {
    setLoadingCatalogs(true);

    const [companiesResult, systemsResult, channelsResult] = await Promise.all([
      cargarTodasLasEmpresasActivas(),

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

  useEffect(() => {
    void cargarCatalogos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function validarListaCorreos(valor?: string | null) {
    if (!valor || !valor.trim()) return true;

    const correos = valor
      .split(";")
      .map((correo) => correo.trim())
      .filter(Boolean);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return correos.every((correo) => emailRegex.test(correo));
  }

  async function guardarTicket(e: React.FormEvent) {
    e.preventDefault();

    const cleanCompanyName = normalizeText(companyName);
    const cleanContactPerson = normalizeText(contactPerson);
    const cleanSystemContpaqi = normalizeText(systemContpaqi);
    const cleanSubject = normalizeText(subject, 150);
    const cleanDescription = normalizeText(description, 2000);

    if (
      !cleanCompanyName ||
      !cleanContactPerson ||
      !cleanSystemContpaqi ||
      !cleanSubject
    ) {
      showToast("Completa empresa, contacto, sistema y asunto.", "error");
      return;
    }

    if (clientPhone && clientPhone.length !== 10) {
      showToast("El teléfono debe tener exactamente 10 dígitos.", "error");
      return;
    }

    if (
      !validarListaCorreos(clientEmail) ||
      !validarListaCorreos(clientEmail2) ||
      !validarListaCorreos(clientEmail3)
    ) {
      showToast("Uno o más correos electrónicos no son válidos.", "error");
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
    const selectedContact = companyContacts.find(
      (contact) => contact.id === selectedContactId,
    );

    const email1 = clientEmail.trim();
    const email2 = clientEmail2.trim();
    const email3 = clientEmail3.trim();

    const { data: createdTicket, error } = await supabase
      .from("tickets")
      .insert([
        {
          company_id:
            companies.find(
              (company) =>
                company.name.toLowerCase() === companyName.trim().toLowerCase(),
            )?.id || null,
          contact_id: selectedContactId || null,
          company_name: cleanCompanyName,
          client_name: cleanContactPerson,
          client_phone: clientPhone.trim() || null,
          contact_person: cleanContactPerson,
          system_contpaqi: cleanSystemContpaqi,
          subject: cleanSubject,
          description: cleanDescription || cleanSubject,
          contact_channel: contactChannel,
          priority,
          status_id: 1,
          user_id: finalUserId,
          assigned_by: finalAdvisorName,
          start_time: new Date().toTimeString().slice(0, 8),
          client_email: email1 || null,
          client_email_2: email2 || null,
          client_email_3: email3 || null,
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

    if (email1 || email2 || email3) {
      await fetch("/api/tickets/send-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "created",

          email: email1,

          email1: email1,
          email2: email2,
          email3: email3,

          ticketNumber: createdTicket?.ticket_number || createdTicket?.id,
          companyName: cleanCompanyName,
          contactName: cleanContactPerson,
          subject: cleanSubject,
          description: cleanDescription || cleanSubject,
          system: cleanSystemContpaqi,
          priority,
          advisorName: advisorName || "Asesor MIDA",
          advisorEmail: advisorEmail || "",
        }),
      });
    }

    onCreated();
    onClose();
  }

  async function loadCompanyContacts(companyName: string) {
    const selectedCompany = companies.find(
      (company) =>
        company.name.toLowerCase() === companyName.trim().toLowerCase(),
    );

    setSelectedContactId("");
    setCompanyContacts([]);
    setContactPerson("");
    setClientEmail("");
    setClientEmail2("");
    setClientEmail3("");
    setClientPhone("");

    if (!selectedCompany) return;

    setLoadingCompanyContacts(true);

    const { data: relations, error: relationsError } = await supabase
      .from("contact_companies")
      .select("contact_id, is_primary")
      .eq("company_id", selectedCompany.id)
      .eq("active", true);

    if (relationsError) {
      setLoadingCompanyContacts(false);
      showToast("No se pudieron cargar las relaciones de contactos.", "error");
      return;
    }

    const contactIds =
      relations?.map((item) => item.contact_id).filter(Boolean) || [];

    if (contactIds.length === 0) {
      setLoadingCompanyContacts(false);
      return;
    }

    const { data: contactsData, error: contactsError } = await supabase
      .from("contacts")
      .select(
        "id, full_name, email, email_1, email_2, email_3, phone, birthday, position, rfc, active",
      )
      .in("id", contactIds)
      .eq("active", true)
      .order("full_name", { ascending: true });

    setLoadingCompanyContacts(false);

    if (contactsError) {
      showToast("No se pudieron cargar los contactos de la empresa.", "error");
      return;
    }

    const contacts =
      contactsData
        ?.map((contact) => {
          const relation = relations?.find(
            (item) => item.contact_id === contact.id,
          );

          return {
            ...contact,
            is_primary: relation?.is_primary || false,
          };
        })
        .sort((a, b) => {
          if (a.is_primary && !b.is_primary) return -1;
          if (!a.is_primary && b.is_primary) return 1;
          return (a.full_name || "").localeCompare(b.full_name || "");
        }) || [];

    setCompanyContacts(contacts);

    if (contacts.length > 0) {
      const primaryContact =
        contacts.find((contact) => contact.is_primary) || contacts[0];

      setSelectedContactId(primaryContact.id);
      setContactPerson(primaryContact.full_name || "");
      setClientEmail(primaryContact.email_1 || primaryContact.email || "");
      setClientEmail2(primaryContact.email_2 || "");
      setClientEmail3(primaryContact.email_3 || "");
      setClientPhone(primaryContact.phone || "");
    }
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

  function getCatalogMatches(options: CatalogOption[], value: string) {
    const cleanValue = value.trim().toLowerCase();

    if (cleanValue.length < 3) return [];

    return options
      .filter((option) => option.name.toLowerCase().includes(cleanValue))
      .slice(0, 30);
  }

  function shouldShowAddButton(options: CatalogOption[], value: string) {
    const cleanValue = value.trim();

    if (cleanValue.length < 3) return false;

    const matches = getCatalogMatches(options, cleanValue);

    return matches.length === 0 && !existsExact(options, cleanValue);
  }

  function existsExact(options: CatalogOption[], value: string) {
    const cleanValue = value.trim().toLowerCase();

    return options.some((option) => option.name.toLowerCase() === cleanValue);
  }

  function handleCompanyCreated(
    company: CatalogOption,
    contact: CreatedCompanyContact,
  ) {
    setCompanies((current) => addOrReplaceOption(current, company));
    setCompanyName(company.name);

    setCompanyContacts([
      {
        ...contact,
        active: contact.active ?? true,
      },
    ]);

    setSelectedContactId(contact.id);
    setContactPerson(contact.full_name || "");
    setClientEmail(contact.email_1 || contact.email || "");
    setClientEmail2(contact.email_2 || "");
    setClientEmail3(contact.email_3 || "");
    setClientPhone(contact.phone || "");

    setShowCompanyCreateModal(false);
  }

  function handleContactAssigned(contact: AssignedCompanyContact) {
    setCompanyContacts((current) => {
      const normalizedContact: CompanyContact = {
        ...contact,
        active: contact.active ?? true,
      };

      const exists = current.some((item) => item.id === normalizedContact.id);

      const updated = exists
        ? current.map((item) =>
            item.id === normalizedContact.id ? normalizedContact : item,
          )
        : [...current, normalizedContact];

      return updated.sort((a, b) => {
        if (a.is_primary && !b.is_primary) return -1;
        if (!a.is_primary && b.is_primary) return 1;
        return (a.full_name || "").localeCompare(b.full_name || "");
      });
    });

    setSelectedContactId(contact.id);
    setContactPerson(contact.full_name || "");
    setClientEmail(contact.email_1 || contact.email || "");
    setClientEmail2(contact.email_2 || "");
    setClientEmail3(contact.email_3 || "");
    setClientPhone(contact.phone || "");
    setShowContactAssignmentModal(false);
  }

  const selectedCompanyForTicket = companies.find(
    (company) =>
      company.name.toLowerCase() === companyName.trim().toLowerCase(),
  );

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
            <div className="relative z-20">
              <label className={labelClass}>Empresa *</label>

              <input
                className={inputClass}
                value={companyName}
                onFocus={() => setOpenCatalog("company")}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  setOpenCatalog("company");
                }}
                placeholder="Escribe al menos 3 caracteres"
                disabled={false}
              />

              {openCatalog === "company" &&
                getCatalogMatches(companies, companyName).length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-[9999] mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
                    {getCatalogMatches(companies, companyName).map(
                      (company) => (
                        <button
                          key={company.id}
                          type="button"
                          onClick={() => {
                            setCompanyName(company.name);
                            setOpenCatalog(null);
                            loadCompanyContacts(company.name);
                          }}
                          className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-blue-50"
                        >
                          {company.name}
                        </button>
                      ),
                    )}
                  </div>
                )}

              {openCatalog === "company" &&
                shouldShowAddButton(companies, companyName) && (
                  <button
                    type="button"
                    className="absolute left-0 right-0 top-full z-[9999] mt-2 w-full rounded-xl border border-dashed border-[#0540F2] bg-blue-50 px-3 py-2 text-sm font-semibold text-[#0540F2] shadow-2xl hover:bg-blue-100"
                    onClick={() => {
                      setOpenCatalog(null);
                      setShowCompanyCreateModal(true);
                    }}
                  >
                    + Crear empresa y contacto "{companyName.trim()}"
                  </button>
                )}
            </div>

            {loadingCompanyContacts && (
              <div className="md:col-span-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-[#0F41A6]">
                Cargando contactos de la empresa...
              </div>
            )}

            <div className="md:col-span-2">
              <label className={labelClass}>Contacto *</label>

              {companyContacts.length > 0 ? (
                <>
                  <select
                    value={selectedContactId}
                    onChange={(e) => {
                      const contactId = e.target.value;
                      setSelectedContactId(contactId);

                      const selected = companyContacts.find(
                        (contact) => contact.id === contactId,
                      );

                      if (!selected) return;

                      setContactPerson(selected.full_name || "");
                      setClientEmail(selected.email_1 || selected.email || "");
                      setClientEmail2(selected.email_2 || "");
                      setClientEmail3(selected.email_3 || "");
                      setClientPhone(selected.phone || "");
                    }}
                    className={inputClass}
                  >
                    <option value="">Selecciona un contacto</option>

                    {companyContacts.map((contact) => (
                      <option key={contact.id} value={contact.id}>
                        {contact.full_name}
                        {contact.position ? ` - ${contact.position}` : ""}
                        {contact.is_primary ? " (Principal)" : ""}
                      </option>
                    ))}
                  </select>

                  <p className="mt-1 text-xs text-slate-400">
                    Al seleccionar un contacto se llenará nombre, correo y
                    teléfono.
                  </p>
                </>
              ) : (
                <input
                  className={inputClass}
                  value={contactPerson}
                  onChange={(e) => {
                    setContactPerson(e.target.value);
                    setSelectedContactId("");
                  }}
                  placeholder="Nombre de la persona que solicita el soporte"
                />
              )}

              {selectedCompanyForTicket && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setShowContactAssignmentModal(true)}
                    className="rounded-xl border border-dashed border-[#0540F2] bg-blue-50 px-4 py-2 text-sm font-semibold text-[#0540F2] transition hover:bg-blue-100"
                  >
                    + Agregar o vincular contacto a esta empresa
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className={labelClass}>Teléfono</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                className={inputClass}
                value={clientPhone}
                onChange={(e) => setClientPhone(formatPhone(e.target.value))}
                placeholder="10 dígitos"
              />

              <p className="mt-1 text-xs text-slate-400">
                Captura solo números, máximo 10 dígitos.
              </p>
            </div>

            <div>
              <label className={labelClass}>Correo 1</label>
              <input
                type="text"
                className={inputClass}
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="correo1@empresa.com; correo2@empresa.com"
              />
            </div>

            <div>
              <label className={labelClass}>Correo 2</label>
              <input
                type="text"
                className={inputClass}
                value={clientEmail2}
                onChange={(e) => setClientEmail2(e.target.value)}
                placeholder="correo3@empresa.com; correo4@empresa.com"
              />
            </div>

            <div>
              <label className={labelClass}>Correo 3</label>
              <input
                type="text"
                className={inputClass}
                value={clientEmail3}
                onChange={(e) => setClientEmail3(e.target.value)}
                placeholder="correo5@empresa.com; correo6@empresa.com"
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
                <option value="">Selecciona un medio de contacto</option>

                {contactChannels.map((channel) => (
                  <option key={channel.id} value={channel.name}>
                    {channel.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-[#0F41A6] font-bold mb-3">Datos del soporte</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative z-20">
              <label className={labelClass}>Sistema *</label>

              <input
                className={inputClass}
                value={systemContpaqi}
                onFocus={() => setOpenCatalog("system")}
                onChange={(e) => {
                  setSystemContpaqi(e.target.value);
                  setOpenCatalog("system");
                }}
                placeholder="Escribe al menos 3 caracteres"
                disabled={loadingCatalogs}
              />

              {openCatalog === "system" &&
                getCatalogMatches(systems, systemContpaqi).length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-[9999] mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
                    {getCatalogMatches(systems, systemContpaqi).map(
                      (system) => (
                        <button
                          key={system.id}
                          type="button"
                          onClick={() => {
                            setSystemContpaqi(system.name);
                            setOpenCatalog(null);
                          }}
                          className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-blue-50"
                        >
                          {system.name}
                        </button>
                      ),
                    )}
                  </div>
                )}

              {openCatalog === "system" &&
                shouldShowAddButton(systems, systemContpaqi) && (
                  <button
                    type="button"
                    className="absolute left-0 right-0 top-full z-[9999] mt-2 w-full rounded-xl border border-dashed border-[#0540F2] bg-blue-50 px-3 py-2 text-sm font-semibold text-[#0540F2] shadow-2xl hover:bg-blue-100"
                    onClick={() =>
                      agregarCatalogo(
                        "ticket_systems",
                        systemContpaqi,
                        (option) => {
                          setSystems((current) =>
                            addOrReplaceOption(current, option),
                          );
                          setSystemContpaqi(option.name);
                          setOpenCatalog(null);
                        },
                        () => {},
                      )
                    }
                  >
                    + Agregar "{systemContpaqi.trim()}"
                  </button>
                )}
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

      {showCompanyCreateModal && (
        <CompanyCreateModal
          initialCompanyName={companyName}
          companies={companies}
          showToast={showToast}
          onClose={() => setShowCompanyCreateModal(false)}
          onCreated={handleCompanyCreated}
        />
      )}

      {showContactAssignmentModal && selectedCompanyForTicket && (
        <ContactAssignmentModal
          company={selectedCompanyForTicket}
          showToast={showToast}
          onClose={() => setShowContactAssignmentModal(false)}
          onContactAssigned={handleContactAssigned}
        />
      )}
    </div>
  );
}
