"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type CatalogItem = {
  id: string;
  name: string;
  full_name?: string;
  active: boolean;
  rfc?: string | null;
  email?: string | null;
  phone?: string | null;
  birthday?: string | null;
  position?: string | null;
  parent_company_id?: string | null;
  address?: string | null;
  notes?: string | null;
};

type CompanyContact = {
  id: string;
  relation_id?: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  birthday?: string | null;
  position?: string | null;
  rfc?: string | null;
  active: boolean;
  relation_active?: boolean;
  is_primary?: boolean;
};

type CompanyTicket = {
  id: string;
  ticket_number?: string | null;
  subject?: string | null;
  status_id?: number | null;
  created_at?: string | null;
  estimated_cost?: number | null;
  has_charge?: boolean | null;
  charge_amount?: number | null;
};

type CatalogConfig = {
  title: string;
  description: string;
  table:
    | "ticket_companies"
    | "ticket_systems"
    | "ticket_contact_channels"
    | "contacts";
  placeholder: string;
};

const catalogs: CatalogConfig[] = [
  {
    title: "Empresas",
    description: "Clientes o empresas que aparecen al crear tickets.",
    table: "ticket_companies",
    placeholder: "Nueva empresa",
  },
  {
    title: "Contactos",
    description:
      "Personas de contacto que pueden asociarse a una o varias empresas.",
    table: "contacts",
    placeholder: "Nuevo contacto",
  },
  {
    title: "Sistemas",
    description: "Sistemas o productos relacionados al soporte.",
    table: "ticket_systems",
    placeholder: "Nuevo sistema",
  },
  {
    title: "Medios de contacto",
    description: "Canales por los que el cliente solicita soporte.",
    table: "ticket_contact_channels",
    placeholder: "Nuevo medio de contacto",
  },
];

type Props = {
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  hideHeader?: boolean;
  onCatalogsUpdated?: () => void;
};

export default function CatalogsManager({
  showToast,
  hideHeader,
  onCatalogsUpdated,
}: Props) {
  const [activeCatalog, setActiveCatalog] = useState<CatalogConfig>(
    catalogs[0],
  );

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [newValue, setNewValue] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [showNewCompanyModal, setShowNewCompanyModal] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<CatalogItem | null>(
    null,
  );
  const [companyContacts, setCompanyContacts] = useState<CompanyContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [allContacts, setAllContacts] = useState<CompanyContact[]>([]);
  const [selectedExistingContactId, setSelectedExistingContactId] =
    useState("");
  const [companyTickets, setCompanyTickets] = useState<CompanyTicket[]>([]);
  const [loadingCompanyTickets, setLoadingCompanyTickets] = useState(false);
  const [companyModalTab, setCompanyModalTab] = useState<
    "datos" | "contactos" | "tickets"
  >("datos");

  const [companyForm, setCompanyForm] = useState({
    name: "",
    rfc: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
    active: true,
  });

  const [newCompanyForm, setNewCompanyForm] = useState({
    name: "",
    rfc: "",
    email: "",
    phone: "",
    parent_company_id: "",
    address: "",
    notes: "",
  });

  const [contactForm, setContactForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    birthday: "",
    position: "",
    rfc: "",
  });
  const [editingContactId, setEditingContactId] = useState<string | null>(null);

  const [editingContactForm, setEditingContactForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    birthday: "",
    position: "",
    rfc: "",
    active: true,
  });

  useEffect(() => {
    loadItems(activeCatalog);
  }, [activeCatalog]);

  async function loadItems(catalog: CatalogConfig) {
    setLoading(true);

    if (catalog.table === "ticket_companies") {
      const { data, error } = await supabase
        .from("ticket_companies")
        .select(
          "id, name, active, rfc, email, phone, parent_company_id, address, notes",
        )
        .order("name", { ascending: true });

      setLoading(false);

      if (error) {
        showToast("No se pudo cargar el catálogo.", "error");
        return;
      }

      setItems((data || []) as CatalogItem[]);
      return;
    }
    if (catalog.table === "contacts") {
      const { data, error } = await supabase
        .from("contacts")
        .select("id, full_name, email, phone, birthday, position, rfc, active")
        .order("full_name", { ascending: true });

      setLoading(false);

      if (error) {
        showToast("No se pudo cargar el catálogo de contactos.", "error");
        return;
      }

      setItems(
        (data || []).map((contact) => ({
          ...contact,
          name: contact.full_name,
        })) as CatalogItem[],
      );

      return;
    }

    const { data, error } = await supabase
      .from(catalog.table)
      .select("id, name, active")
      .order("name", { ascending: true });

    setLoading(false);

    if (error) {
      showToast("No se pudo cargar el catálogo.", "error");
      return;
    }

    setItems((data || []) as CatalogItem[]);
  }

  async function addItem() {
    const cleanValue = newValue.trim();

    if (!cleanValue) {
      showToast("Escribe un valor válido.", "error");
      return;
    }

    const { data: existing } = await supabase
      .from(activeCatalog.table)
      .select("id, name, active")
      .ilike("name", cleanValue)
      .maybeSingle();

    if (existing) {
      showToast("Ese valor ya existe en el catálogo.", "info");
      return;
    }

    const { error } = await supabase.from(activeCatalog.table).insert({
      name: cleanValue,
      active: true,
    });

    if (error) {
      showToast(error.message, "error");
      return;
    }

    setNewValue("");
    await loadItems(activeCatalog);
    showToast("Valor agregado correctamente.", "success");
    onCatalogsUpdated?.();
  }

  async function addCompanyAdvanced() {
    const cleanName = newCompanyForm.name.trim();

    if (!cleanName) {
      showToast("El nombre de la empresa es obligatorio.", "error");
      return;
    }

    const { data: existing } = await supabase
      .from("ticket_companies")
      .select("id")
      .ilike("name", cleanName)
      .maybeSingle();

    if (existing) {
      showToast("Esa empresa ya existe.", "info");
      return;
    }

    const { error } = await supabase.from("ticket_companies").insert({
      name: cleanName,
      active: true,
      rfc: newCompanyForm.rfc.trim() || null,
      email: newCompanyForm.email.trim() || null,
      phone: newCompanyForm.phone.trim() || null,
      parent_company_id: newCompanyForm.parent_company_id || null,
      address: newCompanyForm.address.trim() || null,
      notes: newCompanyForm.notes.trim() || null,
    });

    if (error) {
      showToast(error.message, "error");
      return;
    }

    setShowNewCompanyModal(false);
    setNewValue("");

    setNewCompanyForm({
      name: "",
      rfc: "",
      email: "",
      phone: "",
      parent_company_id: "",
      address: "",
      notes: "",
    });

    await loadItems(activeCatalog);
    showToast("Empresa agregada correctamente.", "success");
    onCatalogsUpdated?.();
  }

  async function saveEdit(item: CatalogItem) {
    const cleanValue = editingValue.trim();

    if (!cleanValue) {
      showToast("El nombre no puede estar vacío.", "error");
      return;
    }

    if (activeCatalog.table === "contacts") {
      const { error } = await supabase
        .from("contacts")
        .update({
          full_name: cleanValue,
          updated_at: new Date().toISOString(),
        })
        .eq("id", item.id);

      if (error) {
        showToast(error.message, "error");
        return;
      }

      setEditingId(null);
      setEditingValue("");
      await loadItems(activeCatalog);
      showToast("Contacto actualizado correctamente.", "success");
      return;
    }

    const { error } = await supabase
      .from(activeCatalog.table)
      .update({ name: cleanValue })
      .eq("id", item.id);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    setEditingId(null);
    setEditingValue("");
    await loadItems(activeCatalog);
    showToast("Valor actualizado correctamente.", "success");
    onCatalogsUpdated?.();
  }

  async function loadAllContacts() {
    const { data, error } = await supabase
      .from("contacts")
      .select("id, full_name, email, phone, birthday, position, rfc, active")
      .eq("active", true)
      .order("full_name", { ascending: true });

    if (error) {
      showToast("No se pudieron cargar los contactos existentes.", "error");
      return;
    }

    setAllContacts(data || []);
  }

  async function openCompanyDetail(company: CatalogItem) {
    setSelectedCompany(company);
    setCompanyModalTab("datos");
    setCompanyForm({
      name: company.name || "",
      rfc: company.rfc || "",
      email: company.email || "",
      phone: company.phone || "",
      address: company.address || "",
      notes: company.notes || "",
      active: company.active !== false,
    });
    await loadAllContacts();
    setSelectedExistingContactId("");
    setLoadingContacts(true);
    setLoadingCompanyTickets(true);

    const { data: ticketsData, error: ticketsError } = await supabase
      .from("tickets")
      .select(
        "id, ticket_number, subject, status_id, created_at, estimated_cost, has_charge, charge_amount",
      )
      .eq("company_id", company.id)
      .order("created_at", { ascending: false })
      .limit(10);

    setLoadingCompanyTickets(false);

    if (ticketsError) {
      showToast("No se pudieron cargar los tickets de la empresa.", "error");
      return;
    }

    setCompanyTickets(ticketsData || []);

    const { data: relations, error } = await supabase
      .from("contact_companies")
      .select("id, contact_id, company_id, is_primary, active")
      .eq("company_id", company.id)
      .eq("active", true);

    if (error) {
      setLoadingContacts(false);
      showToast("No se pudieron cargar los contactos.", "error");
      return;
    }

    const contactIds =
      relations?.map((relation) => relation.contact_id).filter(Boolean) || [];

    if (contactIds.length === 0) {
      setCompanyContacts([]);
      setLoadingContacts(false);
      return;
    }

    const { data: contactsData, error: contactsError } = await supabase
      .from("contacts")
      .select("id, full_name, email, phone, birthday, position, rfc, active")
      .in("id", contactIds)
      .order("full_name", { ascending: true });

    setLoadingContacts(false);

    if (contactsError) {
      showToast("No se pudieron cargar los datos de los contactos.", "error");
      return;
    }

    const contacts =
      contactsData?.map((contact) => {
        const relation = relations?.find(
          (item) => item.contact_id === contact.id,
        );

        return {
          ...contact,
          relation_id: relation?.id,
          relation_active: relation?.active,
          is_primary: relation?.is_primary,
        };
      }) || [];

    setCompanyContacts(contacts);
  }

  async function saveCompanyDetail() {
    if (!selectedCompany) return;

    const cleanName = companyForm.name.trim();

    if (!cleanName) {
      showToast("El nombre de la empresa es obligatorio.", "error");
      return;
    }

    const { error } = await supabase
      .from("ticket_companies")
      .update({
        name: cleanName,
        rfc: companyForm.rfc.trim() || null,
        email: companyForm.email.trim() || null,
        phone: companyForm.phone.trim() || null,
        address: companyForm.address.trim() || null,
        notes: companyForm.notes.trim() || null,
        active: companyForm.active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", selectedCompany.id);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    showToast("Empresa actualizada correctamente.", "success");
    await loadItems(activeCatalog);
    setSelectedCompany(null);
    onCatalogsUpdated?.();
  }

  async function associateExistingContact() {
    if (!selectedCompany || !selectedExistingContactId) {
      showToast("Selecciona un contacto para asociar.", "error");
      return;
    }

    const alreadyAssociated = companyContacts.some(
      (contact) => contact.id === selectedExistingContactId,
    );

    if (alreadyAssociated) {
      showToast("Este contacto ya está asociado a esta empresa.", "info");
      return;
    }

    const selectedContact = allContacts.find(
      (contact) => contact.id === selectedExistingContactId,
    );

    if (!selectedContact) {
      showToast("No se encontró el contacto seleccionado.", "error");
      return;
    }

    const { data: relation, error } = await supabase
      .from("contact_companies")
      .insert({
        contact_id: selectedExistingContactId,
        company_id: selectedCompany.id,
        active: true,
        is_primary: false,
      })
      .select("id, active, is_primary")
      .single();

    if (error || !relation) {
      showToast(error?.message || "No se pudo asociar el contacto.", "error");
      return;
    }

    setCompanyContacts((current) =>
      [
        ...current,
        {
          ...selectedContact,
          relation_id: relation.id,
          relation_active: relation.active,
          is_primary: relation.is_primary,
        },
      ].sort((a, b) => a.full_name.localeCompare(b.full_name)),
    );

    setSelectedExistingContactId("");
    showToast("Contacto asociado correctamente.", "success");
  }

  async function addCompanyContact() {
    if (!selectedCompany) return;

    const cleanName = contactForm.full_name.trim();

    if (!cleanName) {
      showToast("El nombre del contacto es obligatorio.", "error");
      return;
    }

    const { data: contact, error: contactError } = await supabase
      .from("contacts")
      .insert({
        full_name: cleanName,
        email: contactForm.email.trim() || null,
        phone: contactForm.phone.trim() || null,
        birthday: contactForm.birthday || null,
        position: contactForm.position.trim() || null,
        rfc: contactForm.rfc.trim() || null,
        active: true,
      })
      .select("id, full_name, email, phone, birthday, position, rfc, active")
      .single();

    if (contactError || !contact) {
      showToast(
        contactError?.message || "No se pudo crear el contacto.",
        "error",
      );
      return;
    }

    const { data: relation, error: relationError } = await supabase
      .from("contact_companies")
      .insert({
        contact_id: contact.id,
        company_id: selectedCompany.id,
        active: true,
        is_primary: false,
      })
      .select("id, active, is_primary")
      .single();

    if (relationError || !relation) {
      showToast(
        relationError?.message ||
          "No se pudo asociar el contacto a la empresa.",
        "error",
      );
      return;
    }

    setCompanyContacts((current) =>
      [
        ...current,
        {
          ...contact,
          relation_id: relation.id,
          relation_active: relation.active,
          is_primary: relation.is_primary,
        },
      ].sort((a, b) => a.full_name.localeCompare(b.full_name)),
    );

    setContactForm({
      full_name: "",
      email: "",
      phone: "",
      birthday: "",
      position: "",
      rfc: "",
    });

    showToast("Contacto creado y asociado correctamente.", "success");
  }
  function startEditContact(contact: CompanyContact) {
    setEditingContactId(contact.id);

    setEditingContactForm({
      full_name: contact.full_name || "",
      email: contact.email || "",
      phone: contact.phone || "",
      birthday: contact.birthday || "",
      position: contact.position || "",
      rfc: contact.rfc || "",
      active: contact.active !== false,
    });
  }

  async function saveContactEdit() {
    if (!editingContactId) return;

    const cleanName = editingContactForm.full_name.trim();

    if (!cleanName) {
      showToast("El nombre del contacto es obligatorio.", "error");
      return;
    }

    const { data, error } = await supabase
      .from("contacts")
      .update({
        full_name: cleanName,
        email: editingContactForm.email.trim() || null,
        phone: editingContactForm.phone.trim() || null,
        birthday: editingContactForm.birthday || null,
        position: editingContactForm.position.trim() || null,
        rfc: editingContactForm.rfc.trim() || null,
        active: editingContactForm.active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", editingContactId)
      .select("*")
      .single();

    if (error || !data) {
      showToast(
        error?.message || "No se pudo actualizar el contacto.",
        "error",
      );
      return;
    }

    setCompanyContacts((current) =>
      current
        .map((contact) => (contact.id === editingContactId ? data : contact))
        .sort((a, b) => a.full_name.localeCompare(b.full_name)),
    );

    setEditingContactId(null);

    showToast("Contacto actualizado correctamente.", "success");
  }

  async function toggleContactActive(contact: CompanyContact) {
    if (!contact.relation_id) {
      showToast("No se encontró la relación con la empresa.", "error");
      return;
    }

    const nextActive = contact.relation_active === false;

    const { data, error } = await supabase
      .from("contact_companies")
      .update({
        active: nextActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", contact.relation_id)
      .select("id, active, is_primary")
      .single();

    if (error || !data) {
      showToast(
        error?.message || "No se pudo actualizar la relación del contacto.",
        "error",
      );
      return;
    }

    setCompanyContacts((current) =>
      current
        .map((item) =>
          item.id === contact.id
            ? {
                ...item,
                relation_active: data.active,
                is_primary: data.is_primary,
              }
            : item,
        )
        .filter((item) => item.relation_active !== false),
    );

    showToast(
      nextActive
        ? "Contacto asociado nuevamente."
        : "Contacto desasociado de esta empresa.",
      "success",
    );
  }

  async function setPrimaryContact(contact: CompanyContact) {
    if (!selectedCompany || !contact.relation_id) return;

    const { error: resetError } = await supabase
      .from("contact_companies")
      .update({ is_primary: false })
      .eq("company_id", selectedCompany.id);

    if (resetError) {
      showToast(resetError.message, "error");
      return;
    }

    const { error } = await supabase
      .from("contact_companies")
      .update({ is_primary: true })
      .eq("id", contact.relation_id);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    setCompanyContacts((current) =>
      current.map((item) => ({
        ...item,
        is_primary: item.id === contact.id,
      })),
    );

    showToast("Contacto principal actualizado.", "success");
  }

  async function toggleActive(item: CatalogItem) {
    const { error } = await supabase
      .from(activeCatalog.table)
      .update({ active: !item.active })
      .eq("id", item.id);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    await loadItems(activeCatalog);

    showToast(
      item.active ? "Valor desactivado." : "Valor activado.",
      "success",
    );
    onCatalogsUpdated?.();
  }

  function getParentCompanyName(parentId?: string | null) {
    if (!parentId) return null;

    const parent = items.find((item) => item.id === parentId);

    return parent?.name || "Empresa padre";
  }

  function getTicketStatusLabel(statusId?: number | null) {
    if (statusId === 1) return "Abierto";
    if (statusId === 2) return "En proceso";
    if (statusId === 3) return "Cerrado";
    return "Sin estatus";
  }

  function formatMoney(value?: number | null) {
    if (!value || value <= 0) return "$0";

    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
      maximumFractionDigits: 0,
    }).format(value);
  }

  return (
    <div className="space-y-6">
      {!hideHeader && (
        <div className="bg-white rounded-2xl shadow-sm p-5 border border-slate-200">
          <h2 className="text-xl font-bold text-[#0F41A6]">Configuración</h2>
          <p className="text-sm text-slate-500">
            Administra los catálogos usados en la creación de tickets.
          </p>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
        <div className="mb-5 border-b border-slate-200">
          <div className="flex flex-wrap gap-2">
            {catalogs.map((catalog) => {
              const isActive = catalog.table === activeCatalog.table;

              return (
                <button
                  key={catalog.table}
                  type="button"
                  onClick={() => {
                    setActiveCatalog(catalog);
                    setNewValue("");
                    setEditingId(null);
                    setEditingValue("");
                  }}
                  className={`px-4 py-2.5 rounded-t-xl text-sm font-semibold transition ${
                    isActive
                      ? "bg-[#0540F2] text-white shadow-sm"
                      : "bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
                  }`}
                >
                  {catalog.title}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
          <div>
            <h3 className="text-lg font-bold text-[#0F41A6]">
              {activeCatalog.title}
            </h3>
            <p className="text-sm text-slate-500">
              {activeCatalog.description}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <input
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder={activeCatalog.placeholder}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
          />

          <button
            type="button"
            onClick={() => {
              if (activeCatalog.table === "ticket_companies") {
                setNewCompanyForm({
                  name: newValue,
                  rfc: "",
                  email: "",
                  phone: "",
                  parent_company_id: "",
                  address: "",
                  notes: "",
                });
                setShowNewCompanyModal(true);
                return;
              }
              if (activeCatalog.table === "contacts") {
                addContactCatalog();
                return;
              }
              async function addContactCatalog() {
                const cleanName = newValue.trim();

                if (!cleanName) {
                  showToast("Escribe el nombre del contacto.", "error");
                  return;
                }

                const { error } = await supabase.from("contacts").insert({
                  full_name: cleanName,
                  active: true,
                });

                if (error) {
                  showToast(error.message, "error");
                  return;
                }

                setNewValue("");
                await loadItems(activeCatalog);
                showToast("Contacto agregado correctamente.", "success");
              }
              addItem();
            }}
            className="bg-[#0540F2] hover:bg-[#0F41A6] text-white px-5 py-2.5 rounded-xl font-semibold transition"
          >
            Agregar
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Cargando catálogo...</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border border-slate-200 rounded-xl p-3"
              >
                <div className="flex-1">
                  {editingId === item.id ? (
                    <input
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
                    />
                  ) : (
                    <>
                      <p className="font-semibold text-slate-700">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {item.active ? "Activo" : "Inactivo"}

                        {activeCatalog.table === "ticket_companies" &&
                          item.parent_company_id && (
                            <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0540F2]">
                              Subempresa de{" "}
                              {getParentCompanyName(item.parent_company_id)}
                            </span>
                          )}
                      </p>
                    </>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  {editingId === item.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => saveEdit(item)}
                        className="px-3 py-2 rounded-lg bg-[#0540F2] text-white text-sm font-semibold"
                      >
                        Guardar
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditingValue("");
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm font-semibold"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeCatalog.table === "ticket_companies") {
                            openCompanyDetail(item);
                            return;
                          }

                          setEditingId(item.id);
                          setEditingValue(item.name);
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-[#0F41A6] text-sm font-semibold"
                      >
                        Editar
                      </button>

                      {activeCatalog.table !== "ticket_companies" && (
                        <button
                          type="button"
                          onClick={() => toggleActive(item)}
                          className={`px-3 py-2 rounded-lg text-sm font-semibold ${
                            item.active
                              ? "bg-red-50 text-red-600"
                              : "bg-green-50 text-green-600"
                          }`}
                        >
                          {item.active ? "Desactivar" : "Activar"}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}

            {items.length === 0 && (
              <p className="text-sm text-slate-500">
                No hay valores en este catálogo.
              </p>
            )}
          </div>
        )}
      </div>

      {showNewCompanyModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 rounded-t-2xl">
              <div>
                <h3 className="text-xl font-bold text-[#0F41A6]">
                  Nueva empresa
                </h3>
                <p className="text-sm text-slate-500">
                  Registra los datos generales de la empresa.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowNewCompanyModal(false)}
                className="h-9 w-9 rounded-full text-2xl font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Nombre empresa *
                  </label>
                  <input
                    value={newCompanyForm.name}
                    onChange={(e) =>
                      setNewCompanyForm((current) => ({
                        ...current,
                        name: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    RFC
                  </label>
                  <input
                    value={newCompanyForm.rfc}
                    onChange={(e) =>
                      setNewCompanyForm((current) => ({
                        ...current,
                        rfc: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Correo general
                  </label>
                  <input
                    type="email"
                    value={newCompanyForm.email}
                    onChange={(e) =>
                      setNewCompanyForm((current) => ({
                        ...current,
                        email: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Teléfono general
                  </label>
                  <input
                    value={newCompanyForm.phone}
                    onChange={(e) =>
                      setNewCompanyForm((current) => ({
                        ...current,
                        phone: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Empresa padre
                  </label>
                  <select
                    value={newCompanyForm.parent_company_id}
                    onChange={(e) =>
                      setNewCompanyForm((current) => ({
                        ...current,
                        parent_company_id: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  >
                    <option value="">Empresa principal</option>

                    {items.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Dirección
                  </label>
                  <input
                    value={newCompanyForm.address}
                    onChange={(e) =>
                      setNewCompanyForm((current) => ({
                        ...current,
                        address: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Notas
                  </label>
                  <textarea
                    rows={3}
                    value={newCompanyForm.notes}
                    onChange={(e) =>
                      setNewCompanyForm((current) => ({
                        ...current,
                        notes: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowNewCompanyModal(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={addCompanyAdvanced}
                  className="rounded-xl bg-[#0540F2] px-5 py-2.5 font-semibold text-white hover:bg-[#0F41A6]"
                >
                  Guardar empresa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedCompany && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 rounded-t-2xl">
              <div>
                <h3 className="text-xl font-bold text-[#0F41A6]">
                  Detalle de empresa
                </h3>
                <p className="text-sm text-slate-500">
                  Edita datos generales y contactos asociados.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="h-9 w-9 rounded-full text-2xl font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                {[
                  { key: "datos", label: "Datos generales" },
                  { key: "contactos", label: "Contactos" },
                  { key: "tickets", label: "Tickets recientes" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() =>
                      setCompanyModalTab(
                        tab.key as "datos" | "contactos" | "tickets",
                      )
                    }
                    className={`rounded-t-xl px-4 py-2 text-sm font-semibold transition ${
                      companyModalTab === tab.key
                        ? "bg-[#0540F2] text-white"
                        : "bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {companyModalTab === "datos" && (
                <section>
                  <h4 className="mb-3 font-bold text-[#0F41A6]">
                    Datos generales
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Nombre empresa *
                      </label>
                      <input
                        value={companyForm.name}
                        onChange={(e) =>
                          setCompanyForm((current) => ({
                            ...current,
                            name: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        RFC
                      </label>
                      <input
                        value={companyForm.rfc}
                        onChange={(e) =>
                          setCompanyForm((current) => ({
                            ...current,
                            rfc: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Correo general
                      </label>
                      <input
                        type="email"
                        value={companyForm.email}
                        onChange={(e) =>
                          setCompanyForm((current) => ({
                            ...current,
                            email: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Teléfono general
                      </label>
                      <input
                        value={companyForm.phone}
                        onChange={(e) =>
                          setCompanyForm((current) => ({
                            ...current,
                            phone: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Empresa padre
                      </label>

                      <select
                        value={selectedCompany?.parent_company_id || ""}
                        onChange={async (e) => {
                          if (!selectedCompany) return;

                          const parentId = e.target.value || null;

                          const { error } = await supabase
                            .from("ticket_companies")
                            .update({
                              parent_company_id: parentId,
                              updated_at: new Date().toISOString(),
                            })
                            .eq("id", selectedCompany.id);

                          if (error) {
                            showToast(error.message, "error");
                            return;
                          }

                          setSelectedCompany((current) =>
                            current
                              ? {
                                  ...current,
                                  parent_company_id: parentId,
                                }
                              : current,
                          );

                          await loadItems(activeCatalog);
                          showToast("Empresa padre actualizada.", "success");
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      >
                        <option value="">Empresa principal</option>

                        {items
                          .filter((item) => item.id !== selectedCompany?.id)
                          .map((company) => (
                            <option key={company.id} value={company.id}>
                              {company.name}
                            </option>
                          ))}
                      </select>

                      <p className="mt-1 text-xs text-slate-400">
                        Si seleccionas una empresa padre, esta empresa
                        funcionará como subempresa.
                      </p>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Dirección
                      </label>
                      <input
                        value={companyForm.address}
                        onChange={(e) =>
                          setCompanyForm((current) => ({
                            ...current,
                            address: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Notas
                      </label>
                      <textarea
                        rows={3}
                        value={companyForm.notes}
                        onChange={(e) =>
                          setCompanyForm((current) => ({
                            ...current,
                            notes: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>
                  </div>

                  <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={companyForm.active}
                        onChange={(e) =>
                          setCompanyForm((current) => ({
                            ...current,
                            active: e.target.checked,
                          }))
                        }
                        className="mt-1 h-4 w-4 accent-[#0540F2]"
                      />

                      <div>
                        <p className="text-sm font-semibold text-slate-700">
                          Empresa activa
                        </p>
                        <p className="text-xs text-slate-500">
                          Si desmarcas esta opción, la empresa quedará inactiva
                          y no aparecerá al crear nuevos tickets.
                        </p>
                      </div>
                    </label>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={saveCompanyDetail}
                      className="rounded-xl bg-[#0540F2] px-5 py-2.5 font-semibold text-white hover:bg-[#0F41A6]"
                    >
                      Guardar empresa
                    </button>
                  </div>
                </section>
              )}

              {companyModalTab === "contactos" && (
                <section className="border-t border-slate-200 pt-5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-[#0F41A6]">Contactos</h4>
                      <p className="text-sm text-slate-500">
                        Personas asociadas a esta empresa.
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="mb-4 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                        <h5 className="mb-3 font-semibold text-[#0F41A6]">
                          Asociar contacto existente
                        </h5>

                        <div className="flex flex-col md:flex-row gap-3">
                          <select
                            value={selectedExistingContactId}
                            onChange={(e) =>
                              setSelectedExistingContactId(e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                          >
                            <option value="">Selecciona un contacto</option>

                            {allContacts
                              .filter(
                                (contact) =>
                                  !companyContacts.some(
                                    (companyContact) =>
                                      companyContact.id === contact.id,
                                  ),
                              )
                              .map((contact) => (
                                <option key={contact.id} value={contact.id}>
                                  {contact.full_name}
                                  {contact.email ? ` - ${contact.email}` : ""}
                                </option>
                              ))}
                          </select>

                          <button
                            type="button"
                            onClick={associateExistingContact}
                            className="rounded-xl bg-[#0540F2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F41A6]"
                          >
                            Asociar
                          </button>
                        </div>
                      </div>
                      <h5 className="mb-3 font-semibold text-slate-700">
                        Agregar contacto
                      </h5>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Nombre *
                          </label>
                          <input
                            value={contactForm.full_name}
                            onChange={(e) =>
                              setContactForm((current) => ({
                                ...current,
                                full_name: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Correo
                          </label>
                          <input
                            type="email"
                            value={contactForm.email}
                            onChange={(e) =>
                              setContactForm((current) => ({
                                ...current,
                                email: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Teléfono
                          </label>
                          <input
                            value={contactForm.phone}
                            onChange={(e) =>
                              setContactForm((current) => ({
                                ...current,
                                phone: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Puesto
                          </label>
                          <input
                            value={contactForm.position}
                            onChange={(e) =>
                              setContactForm((current) => ({
                                ...current,
                                position: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            RFC
                          </label>
                          <input
                            value={contactForm.rfc}
                            onChange={(e) =>
                              setContactForm((current) => ({
                                ...current,
                                rfc: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Cumpleaños
                          </label>
                          <input
                            type="date"
                            value={contactForm.birthday}
                            onChange={(e) =>
                              setContactForm((current) => ({
                                ...current,
                                birthday: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={addCompanyContact}
                          className="rounded-xl bg-[#0540F2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F41A6]"
                        >
                          Agregar contacto
                        </button>
                      </div>
                    </div>
                  </div>

                  {loadingContacts ? (
                    <p className="text-sm text-slate-500">
                      Cargando contactos...
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {companyContacts.map((contact) => (
                        <div
                          key={contact.id}
                          className={`rounded-xl border p-3 ${
                            contact.active === false
                              ? "border-slate-200 bg-slate-50 opacity-70"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          {editingContactId === contact.id ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                                    Nombre *
                                  </label>
                                  <input
                                    value={editingContactForm.full_name}
                                    onChange={(e) =>
                                      setEditingContactForm((current) => ({
                                        ...current,
                                        full_name: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                                    Correo
                                  </label>
                                  <input
                                    type="email"
                                    value={editingContactForm.email}
                                    onChange={(e) =>
                                      setEditingContactForm((current) => ({
                                        ...current,
                                        email: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                                    Teléfono
                                  </label>
                                  <input
                                    value={editingContactForm.phone}
                                    onChange={(e) =>
                                      setEditingContactForm((current) => ({
                                        ...current,
                                        phone: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                                    Puesto
                                  </label>
                                  <input
                                    value={editingContactForm.position}
                                    onChange={(e) =>
                                      setEditingContactForm((current) => ({
                                        ...current,
                                        position: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                                    RFC
                                  </label>
                                  <input
                                    value={editingContactForm.rfc}
                                    onChange={(e) =>
                                      setEditingContactForm((current) => ({
                                        ...current,
                                        rfc: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                                    Cumpleaños
                                  </label>
                                  <input
                                    type="date"
                                    value={editingContactForm.birthday}
                                    onChange={(e) =>
                                      setEditingContactForm((current) => ({
                                        ...current,
                                        birthday: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                                  />
                                </div>
                              </div>

                              <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                                <input
                                  type="checkbox"
                                  checked={editingContactForm.active}
                                  onChange={(e) =>
                                    setEditingContactForm((current) => ({
                                      ...current,
                                      active: e.target.checked,
                                    }))
                                  }
                                />
                                Contacto activo
                              </label>

                              <div className="flex flex-col sm:flex-row justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingContactId(null)}
                                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                  Cancelar
                                </button>

                                <button
                                  type="button"
                                  onClick={saveContactEdit}
                                  className="rounded-lg bg-[#0540F2] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0F41A6]"
                                >
                                  Guardar contacto
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                              <div>
                                <p className="font-semibold text-slate-700">
                                  {contact.full_name}
                                  {contact.active === false && (
                                    <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">
                                      Inactivo
                                    </span>
                                  )}
                                </p>

                                <p className="text-sm text-slate-500">
                                  {contact.position || "Sin puesto"} ·{" "}
                                  {contact.email || "Sin correo"} ·{" "}
                                  {contact.phone || "Sin teléfono"}
                                </p>

                                {(contact.rfc || contact.birthday) && (
                                  <p className="mt-1 text-xs text-slate-400">
                                    {contact.rfc ? `RFC: ${contact.rfc}` : ""}
                                    {contact.rfc && contact.birthday
                                      ? " · "
                                      : ""}
                                    {contact.birthday
                                      ? `Cumpleaños: ${contact.birthday}`
                                      : ""}
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-col sm:flex-row gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditContact(contact)}
                                  className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-[#0540F2] hover:bg-blue-100"
                                >
                                  Editar
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setPrimaryContact(contact)}
                                  className={`px-3 py-2 rounded-lg text-sm font-semibold ${
                                    contact.is_primary
                                      ? "bg-yellow-100 text-yellow-700"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {contact.is_primary
                                    ? "Principal"
                                    : "Marcar principal"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => toggleContactActive(contact)}
                                  className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                                    contact.active === false
                                      ? "bg-green-50 text-green-600"
                                      : "bg-red-50 text-red-600"
                                  }`}
                                >
                                  {contact.active === false
                                    ? "Activar"
                                    : "Desactivar"}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}

                      {companyContacts.length === 0 && (
                        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                          Esta empresa aún no tiene contactos registrados.
                        </p>
                      )}
                    </div>
                  )}
                </section>
              )}

              {companyModalTab === "tickets" && (
                <section className="border-t border-slate-200 pt-5">
                  <div className="mb-3">
                    <h4 className="font-bold text-[#0F41A6]">
                      Tickets recientes
                    </h4>
                    <p className="text-sm text-slate-500">
                      Últimos tickets registrados para esta empresa.
                    </p>
                  </div>

                  {loadingCompanyTickets ? (
                    <p className="text-sm text-slate-500">
                      Cargando tickets...
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {companyTickets.map((ticket) => (
                        <div
                          key={ticket.id}
                          className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-xl border border-slate-200 p-3"
                        >
                          <div>
                            <p className="font-semibold text-[#0540F2]">
                              {ticket.ticket_number || ticket.id}
                            </p>

                            <p className="text-sm text-slate-600">
                              {ticket.subject || "Sin asunto"}
                            </p>

                            <p className="text-xs text-slate-400">
                              {ticket.created_at
                                ? new Date(
                                    ticket.created_at,
                                  ).toLocaleDateString()
                                : "-"}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0540F2]">
                              {getTicketStatusLabel(ticket.status_id)}
                            </span>

                            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                              Estimado {formatMoney(ticket.estimated_cost)}
                            </span>

                            {ticket.has_charge && (
                              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                                Cobrado {formatMoney(ticket.charge_amount)}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}

                      {companyTickets.length === 0 && (
                        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                          Esta empresa aún no tiene tickets registrados.
                        </p>
                      )}
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
