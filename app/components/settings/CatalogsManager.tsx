"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import {
  formatPhone,
  formatRfc,
  isValidEmail,
  normalizeText,
} from "@/app/utils/inputFormatters";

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

type ContactCompanyRelation = {
  relation_id: string;
  company_id: string;
  company_name: string;
  is_primary?: boolean;
  active?: boolean;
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
type Contact = {
  id: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  birthday?: string | null;
  position?: string | null;
  rfc?: string | null;
  active: boolean;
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
  userRole?: string;
};

export default function CatalogsManager({
  showToast,
  hideHeader,
  onCatalogsUpdated,
  userRole,
}: Props) {
  const isAdmin = userRole === "admin";
  const isSupport = userRole === "support" || userRole === "soporte";

  const availableCatalogs = isAdmin
    ? catalogs
    : isSupport
      ? catalogs.filter(
          (catalog) =>
            catalog.table === "ticket_companies" ||
            catalog.table === "contacts",
        )
      : catalogs.filter(
          (catalog) =>
            catalog.table === "ticket_companies" ||
            catalog.table === "contacts",
        );

  const [activeCatalog, setActiveCatalog] = useState<CatalogConfig>(
    availableCatalogs[0],
  );

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [newValue, setNewValue] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [contactCompanyId, setContactCompanyId] = useState("");
  const [contactCompanySearch, setContactCompanySearch] = useState("");
  const [parentCompanySearch, setParentCompanySearch] = useState("");
  const [editParentCompanySearch, setEditParentCompanySearch] = useState("");
  const [editSelectedParentCompanyId, setEditSelectedParentCompanyId] =
    useState<string | null>(null);
  const [showEditParentCompanyResults, setShowEditParentCompanyResults] =
    useState(false);
  const [selectedParentCompanyId, setSelectedParentCompanyId] = useState<
    string | null
  >(null);
  const [showParentCompanyResults, setShowParentCompanyResults] =
    useState(false);
  const [contactIsPrimary, setContactIsPrimary] = useState(false);
  const [editingValue, setEditingValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [showNewCompanyModal, setShowNewCompanyModal] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<CatalogItem | null>(
    null,
  );
  const [companyContacts, setCompanyContacts] = useState<CompanyContact[]>([]);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [currentCatalogPage, setCurrentCatalogPage] = useState(1);
  const itemsPerPage = 50;
  const [totalItems, setTotalItems] = useState(0);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactCompanies, setContactCompanies] = useState<
    ContactCompanyRelation[]
  >([]);
  const [loadingContactCompanies, setLoadingContactCompanies] = useState(false);
  const [companySearchForContact, setCompanySearchForContact] = useState("");
  const [companyResultsForContact, setCompanyResultsForContact] = useState<
    CatalogItem[]
  >([]);
  const [selectedCompanyForContact, setSelectedCompanyForContact] =
    useState<CatalogItem | null>(null);
  const [allContacts, setAllContacts] = useState<CompanyContact[]>([]);
  const [selectedExistingContactId, setSelectedExistingContactId] =
    useState("");
  const [companyTickets, setCompanyTickets] = useState<CompanyTicket[]>([]);
  const [existingContactSearch, setExistingContactSearch] = useState("");
  const [selectedExistingContact, setSelectedExistingContact] =
    useState<CompanyContact | null>(null);
  const [showExistingContactResults, setShowExistingContactResults] =
    useState(false);
  const [loadingCompanyTickets, setLoadingCompanyTickets] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactModalTab, setContactModalTab] = useState<"datos" | "empresas">(
    "datos",
  );
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const [contactCatalogForm, setContactCatalogForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    birthday: "",
    position: "",
    rfc: "",
    active: true,
  });
  const [companyModalTab, setCompanyModalTab] = useState<
    "datos" | "contactos" | "tickets"
  >("datos");
  const [companiesForContact, setCompaniesForContact] = useState<CatalogItem[]>(
    [],
  );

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
    const timer = setTimeout(() => {
      loadItems(activeCatalog);
    }, 300);

    return () => clearTimeout(timer);
  }, [activeCatalog, catalogSearch, currentCatalogPage]);

  async function loadItems(catalog: CatalogConfig) {
    setLoading(true);

    const cleanSearch = catalogSearch.trim();
    const from = (currentCatalogPage - 1) * itemsPerPage;
    const to = from + itemsPerPage - 1;

    if (catalog.table === "ticket_companies") {
      let query = supabase
        .from("ticket_companies")
        .select(
          "id, name, active, rfc, email, phone, parent_company_id, address, notes",
          { count: "exact" },
        );

      if (cleanSearch) {
        query = query.or(
          `name.ilike.%${cleanSearch}%,rfc.ilike.%${cleanSearch}%,email.ilike.%${cleanSearch}%,phone.ilike.%${cleanSearch}%`,
        );
      }

      const { data, error, count } = await query
        .order("name", { ascending: true })
        .range(from, to);

      setLoading(false);

      if (error) {
        showToast("No se pudo cargar el catálogo.", "error");
        return;
      }

      setTotalItems(count || 0);
      setItems((data || []) as CatalogItem[]);
      return;
    }
    if (catalog.table === "contacts") {
      let query = supabase
        .from("contacts")
        .select(
          "id, full_name, email, phone, birthday, position, rfc, active",
          {
            count: "exact",
          },
        );

      if (cleanSearch) {
        query = query.or(
          `full_name.ilike.%${cleanSearch}%,email.ilike.%${cleanSearch}%,phone.ilike.%${cleanSearch}%,rfc.ilike.%${cleanSearch}%,position.ilike.%${cleanSearch}%`,
        );
      }

      const { data, error, count } = await query
        .order("full_name", { ascending: true })
        .range(from, to);

      setLoading(false);

      if (error) {
        showToast("No se pudo cargar el catálogo de contactos.", "error");
        return;
      }

      setTotalItems(count || 0);

      setItems(
        (data || []).map((contact) => ({
          ...contact,
          name: contact.full_name,
        })) as CatalogItem[],
      );

      return;
    }

    let query = supabase
      .from(catalog.table)
      .select("id, name, active", { count: "exact" });

    if (cleanSearch) {
      query = query.ilike("name", `%${cleanSearch}%`);
    }

    const { data, error, count } = await query
      .order("name", { ascending: true })
      .range(from, to);

    setLoading(false);

    if (error) {
      showToast("No se pudo cargar el catálogo.", "error");
      return;
    }

    setTotalItems(count || 0);
    setItems((data || []) as CatalogItem[]);
  }

  async function addItem() {
    const cleanValue = normalizeText(newValue, 120);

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

  async function loadCompaniesForContact() {
    const { data, error } = await supabase
      .from("ticket_companies")
      .select("id, name, active")
      .eq("active", true)
      .order("name", { ascending: true });

    if (error) {
      showToast("No se pudieron cargar las empresas.", "error");
      return;
    }

    setCompaniesForContact((data || []) as CatalogItem[]);
  }

  async function saveContactCatalog() {
    const cleanName = normalizeText(contactCatalogForm.full_name, 120);
    if (!cleanName) {
      showToast("El nombre del contacto es obligatorio.", "error");
      return;
    }

    if (contactCatalogForm.phone && contactCatalogForm.phone.length !== 10) {
      showToast("El teléfono debe contener exactamente 10 dígitos.", "error");
      return;
    }

    if (!isValidEmail(contactCatalogForm.email)) {
      showToast("El correo electrónico no es válido.", "error");
      return;
    }

    const payload = {
      full_name: cleanName,
      email: normalizeText(contactCatalogForm.email) || null,
      phone: contactCatalogForm.phone.trim() || null,
      position: normalizeText(contactCatalogForm.position, 100) || null,
      rfc: contactCatalogForm.rfc.trim() || null,
      active: contactCatalogForm.active,
      updated_at: new Date().toISOString(),
    };

    let contactId = editingContact?.id || "";

    if (editingContact) {
      const { error } = await supabase
        .from("contacts")
        .update(payload)
        .eq("id", editingContact.id);

      if (error) {
        showToast(error.message, "error");
        return;
      }
    } else {
      const { data, error } = await supabase
        .from("contacts")
        .insert(payload)
        .select("id")
        .single();

      if (error || !data) {
        showToast(error?.message || "No se pudo crear el contacto.", "error");
        return;
      }

      contactId = data.id;
    }

    if (!editingContact && contactCompanyId) {
      if (contactIsPrimary) {
        const { error: resetPrimaryError } = await supabase
          .from("contact_companies")
          .update({ is_primary: false })
          .eq("company_id", contactCompanyId);

        if (resetPrimaryError) {
          showToast(resetPrimaryError.message, "error");
          return;
        }
      }

      const { error: relationError } = await supabase
        .from("contact_companies")
        .insert({
          contact_id: contactId,
          company_id: contactCompanyId,
          is_primary: contactIsPrimary,
          active: true,
        });

      if (relationError) {
        showToast(
          "El contacto se creó, pero no se pudo asociar a la empresa.",
          "error",
        );
        return;
      }
    }

    //if (error) {
    //  showToast(error.message, "error");
    //  return;
    //}
    setShowContactModal(false);
    setEditingContact(null);
    setNewValue("");
    setContactCompanyId("");
    setContactIsPrimary(false);
    setContactCompanySearch("");

    setEditingContactId(null);
    setContactCompanies([]);
    setCompanySearchForContact("");
    setCompanyResultsForContact([]);
    setSelectedCompanyForContact(null);

    setContactCatalogForm({
      full_name: "",
      email: "",
      phone: "",
      birthday: "",
      position: "",
      rfc: "",
      active: true,
    });

    await loadItems(activeCatalog);

    showToast(
      editingContact
        ? "Contacto actualizado correctamente."
        : "Contacto creado correctamente.",
      "success",
    );

    onCatalogsUpdated?.();
  }

  async function addCompanyAdvanced() {
    const cleanName = normalizeText(newCompanyForm.name, 150);

    if (!cleanName) {
      showToast("El nombre de la empresa es obligatorio.", "error");
      return;
    }

    if (newCompanyForm.phone && newCompanyForm.phone.length !== 10) {
      showToast("El teléfono debe contener exactamente 10 dígitos.", "error");
      return;
    }

    if (!isValidEmail(newCompanyForm.email)) {
      showToast("El correo electrónico no es válido.", "error");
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
      email: normalizeText(newCompanyForm.email) || null,
      phone: newCompanyForm.phone.trim() || null,
      parent_company_id: selectedParentCompanyId || null,
      address: normalizeText(newCompanyForm.address, 300) || null,
      notes: normalizeText(newCompanyForm.notes, 1000) || null,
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
    setParentCompanySearch("");
    setSelectedParentCompanyId(null);
    setShowParentCompanyResults(false);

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

  async function searchCompaniesForContact(search: string) {
    const cleanSearch = search.trim();

    setCompanySearchForContact(search);
    setSelectedCompanyForContact(null);

    if (cleanSearch.length < 3) {
      setCompanyResultsForContact([]);
      return;
    }

    const { data, error } = await supabase
      .from("ticket_companies")
      .select("id, name, active, rfc, email, phone")
      .eq("active", true)
      .or(
        `name.ilike.%${cleanSearch}%,rfc.ilike.%${cleanSearch}%,email.ilike.%${cleanSearch}%,phone.ilike.%${cleanSearch}%`,
      )
      .order("name", { ascending: true })
      .limit(8);

    if (error) {
      showToast("No se pudieron buscar empresas.", "error");
      return;
    }

    setCompanyResultsForContact((data || []) as CatalogItem[]);
  }

  async function linkCompanyToContact() {
    const contactId = editingContact?.id || editingContactId;

    if (!contactId) {
      showToast("No se encontró el contacto en edición.", "error");
      return;
    }

    if (!selectedCompanyForContact) {
      showToast("Selecciona una empresa para vincular.", "error");
      return;
    }

    const { data: existingRelation, error: existingError } = await supabase
      .from("contact_companies")
      .select("id, active")
      .eq("contact_id", contactId)
      .eq("company_id", selectedCompanyForContact.id)
      .maybeSingle();

    if (existingError) {
      showToast(existingError.message, "error");
      return;
    }

    if (existingRelation) {
      const { error } = await supabase
        .from("contact_companies")
        .update({
          active: true,
          is_primary: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingRelation.id);

      if (error) {
        showToast(error.message, "error");
        return;
      }
    } else {
      const { error } = await supabase.from("contact_companies").insert({
        contact_id: contactId,
        company_id: selectedCompanyForContact.id,
        active: true,
        is_primary: false,
      });

      if (error) {
        showToast(error.message, "error");
        return;
      }
    }

    setCompanySearchForContact("");
    setCompanyResultsForContact([]);
    setSelectedCompanyForContact(null);

    await loadContactCompanies(contactId);

    showToast("Empresa vinculada correctamente.", "success");
  }

  async function unlinkCompanyFromContact(
    relationId: string,
    companyName: string,
  ) {
    const confirmed = window.confirm(
      `¿Deseas desvincular "${companyName}" de este contacto?`,
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("contact_companies")
      .update({
        active: false,
      })
      .eq("id", relationId);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    if (editingContactId) {
      await loadContactCompanies(editingContactId);
    }

    showToast("Empresa desvinculada correctamente.", "success");
  }

  async function setPrimaryCompanyForContact(
    relationId: string,
    companyId: string,
  ) {
    const contactId = editingContact?.id || editingContactId;

    if (!contactId) return;

    const { error: resetError } = await supabase
      .from("contact_companies")
      .update({ is_primary: false })
      .eq("contact_id", contactId);

    if (resetError) {
      showToast(resetError.message, "error");
      return;
    }

    const { error } = await supabase
      .from("contact_companies")
      .update({ is_primary: true })
      .eq("id", relationId);

    if (error) {
      showToast(error.message, "error");
      return;
    }

    await loadContactCompanies(contactId);

    showToast("Empresa principal actualizada.", "success");
  }

  async function loadContactCompanies(contactId: string) {
    setLoadingContactCompanies(true);

    const { data: relations, error } = await supabase
      .from("contact_companies")
      .select(
        `
      id,
      company_id,
      is_primary,
      active
    `,
      )
      .eq("contact_id", contactId)
      .eq("active", true);

    if (error) {
      setLoadingContactCompanies(false);
      showToast("No se pudieron cargar las empresas vinculadas.", "error");
      return;
    }

    if (!relations || relations.length === 0) {
      setContactCompanies([]);
      setLoadingContactCompanies(false);
      return;
    }

    const companyIds = relations.map((r) => r.company_id);

    const { data: companies, error: companiesError } = await supabase
      .from("ticket_companies")
      .select("id, name")
      .in("id", companyIds);

    setLoadingContactCompanies(false);

    if (companiesError) {
      showToast("No se pudieron cargar las empresas.", "error");
      return;
    }

    const result = relations.map((relation) => ({
      relation_id: relation.id,
      company_id: relation.company_id,
      company_name:
        companies?.find((c) => c.id === relation.company_id)?.name || "Empresa",
      is_primary: relation.is_primary,
      active: relation.active,
    }));

    setContactCompanies(result);
  }

  async function openCompanyDetail(company: CatalogItem) {
    setSelectedCompany(company);
    setEditingContactId(null);
    setEditingContactForm({
      full_name: "",
      email: "",
      phone: "",
      birthday: "",
      position: "",
      rfc: "",
      active: true,
    });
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
    if (company.parent_company_id) {
      const { data: parentCompany } = await supabase
        .from("ticket_companies")
        .select("id, name")
        .eq("id", company.parent_company_id)
        .single();

      setEditSelectedParentCompanyId(company.parent_company_id);

      setEditParentCompanySearch(parentCompany?.name || "");
    } else {
      setEditSelectedParentCompanyId(null);
      setEditParentCompanySearch("");
    }

    setShowEditParentCompanyResults(false);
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

    const apiUrl = process.env.NEXT_PUBLIC_SOPORTE_MIDA_API_URL;

    if (!apiUrl) {
      showToast("No está configurada la URL de la API.", "error");
      return;
    }

    const response = await fetch(
      `${apiUrl}/api/companies/${selectedCompany.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          rfc: companyForm.rfc.trim() || null,
          email: companyForm.email.trim() || null,
          phone: companyForm.phone.trim() || null,
          active: companyForm.active,
        }),
      },
    );

    if (!response.ok) {
      const message = await response.text();
      showToast(message || "No se pudo actualizar la empresa.", "error");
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
    setSelectedExistingContact(null);
    setExistingContactSearch("");
    setShowExistingContactResults(false);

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

    setCompanySearchForContact("");
    setCompanyResultsForContact([]);
    setSelectedCompanyForContact(null);

    loadContactCompanies(contact.id);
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

  const filteredCompaniesForContact =
    contactCompanySearch.trim().length >= 3
      ? companiesForContact.filter((company) =>
          company.name
            .toLowerCase()
            .includes(contactCompanySearch.trim().toLowerCase()),
        )
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-[#0F41A6]">
          Administración de catálogos
        </h3>
        <p className="text-sm text-slate-500">
          Ajustes generales de catálogos para tickets
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
        <div className="mb-5 border-b border-slate-200">
          <div className="flex flex-wrap gap-2">
            {availableCatalogs.map((catalog) => {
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

                    setCatalogSearch("");
                    setCurrentCatalogPage(1);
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

        <div className="mb-4">
          <input
            type="text"
            value={catalogSearch}
            onChange={(e) => {
              setCatalogSearch(e.target.value);
              setCurrentCatalogPage(1);
            }}
            placeholder={
              activeCatalog.table === "ticket_companies"
                ? "Buscar empresa por nombre, RFC, correo o teléfono..."
                : activeCatalog.table === "contacts"
                  ? "Buscar contacto por nombre, correo, teléfono, RFC o puesto..."
                  : `Buscar en ${activeCatalog.title.toLowerCase()}...`
            }
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0540F2]"
          />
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
                setEditingContact(null);

                setContactCatalogForm({
                  full_name: newValue,
                  email: "",
                  phone: "",
                  birthday: "",
                  position: "",
                  rfc: "",
                  active: true,
                });

                setContactCompanyId("");
                setContactIsPrimary(false);
                setContactCompanySearch("");

                loadCompaniesForContact();
                setContactModalTab("datos");
                setShowContactModal(true);
                return;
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
                  ) : activeCatalog.table === "contacts" ? (
                    <>
                      <p className="font-semibold text-slate-700">
                        {item.name}
                        {item.active === false && (
                          <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">
                            Inactivo
                          </span>
                        )}
                      </p>

                      <p className="text-sm text-slate-500">
                        {item.position || "Sin puesto"} ·{" "}
                        {item.email || "Sin correo"} ·{" "}
                        {item.phone || "Sin teléfono"}
                      </p>

                      {(item.rfc || item.birthday) && (
                        <p className="mt-1 text-xs text-slate-400">
                          {item.rfc ? `RFC: ${item.rfc}` : ""}
                          {item.rfc && item.birthday ? " · " : ""}
                          {item.birthday ? `Cumpleaños: ${item.birthday}` : ""}
                        </p>
                      )}

                      {item.active !== false && (
                        <p className="mt-1 text-xs text-green-600 font-semibold">
                          Activo
                        </p>
                      )}
                    </>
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

                          if (activeCatalog.table === "contacts") {
                            setEditingContact(item as Contact);

                            setContactCatalogForm({
                              full_name: item.full_name || item.name || "",
                              email: item.email || "",
                              phone: item.phone || "",
                              birthday: item.birthday || "",
                              position: item.position || "",
                              rfc: item.rfc || "",
                              active: item.active !== false,
                            });
                            setEditingContactId(item.id);

                            setCompanySearchForContact("");
                            setCompanyResultsForContact([]);
                            setSelectedCompanyForContact(null);

                            loadContactCompanies(item.id);
                            setContactModalTab("datos");
                            setShowContactModal(true);
                            return;
                          }

                          setEditingId(item.id);
                          setEditingValue(item.name);
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-[#0F41A6] text-sm font-semibold"
                      >
                        Editar
                      </button>

                      {/* {activeCatalog.table !== "ticket_companies" && (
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
                      )} */}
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
            <div className="flex items-center justify-between border-t border-slate-200 pt-4 mt-4">
              <p className="text-sm text-slate-500">
                Mostrando {items.length} de {totalItems} registros
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentCatalogPage === 1}
                  onClick={() =>
                    setCurrentCatalogPage((page) => Math.max(1, page - 1))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ← Anterior
                </button>

                <span className="px-3 py-2 text-sm font-medium text-slate-600">
                  Página {currentCatalogPage}
                </span>

                <button
                  type="button"
                  disabled={currentCatalogPage * itemsPerPage >= totalItems}
                  onClick={() => setCurrentCatalogPage((page) => page + 1)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Siguiente →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showContactModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 rounded-t-2xl">
              <div>
                <h3 className="text-xl font-bold text-[#0F41A6]">
                  {editingContact ? "Editar contacto" : "Nuevo contacto"}
                </h3>
                <p className="text-sm text-slate-500">
                  Registra los datos generales del contacto.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowContactModal(false);
                  setEditingContact(null);
                  setContactCompanyId("");
                  setContactIsPrimary(false);
                  setContactCompanySearch("");

                  setEditingContactId(null);
                  setContactCompanies([]);
                  setCompanySearchForContact("");
                  setCompanyResultsForContact([]);
                  setSelectedCompanyForContact(null);
                }}
                className="h-9 w-9 rounded-full text-2xl font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 p-6">
              {editingContact && (
                <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                  {[
                    { key: "datos", label: "Datos generales" },
                    { key: "empresas", label: "Empresas" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() =>
                        setContactModalTab(tab.key as "datos" | "empresas")
                      }
                      className={`rounded-t-xl px-4 py-2 text-sm font-semibold transition ${
                        contactModalTab === tab.key
                          ? "bg-[#0540F2] text-white"
                          : "bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
              {contactModalTab === "datos" && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Nombre completo *
                      </label>
                      <input
                        value={contactCatalogForm.full_name}
                        onChange={(e) =>
                          setContactCatalogForm((current) => ({
                            ...current,
                            full_name: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Correo
                      </label>
                      <input
                        type="email"
                        value={contactCatalogForm.email}
                        onChange={(e) =>
                          setContactCatalogForm((current) => ({
                            ...current,
                            email: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Teléfono
                      </label>
                      <input
                        value={contactCatalogForm.phone}
                        onChange={(e) =>
                          setContactCatalogForm({
                            ...contactCatalogForm,
                            phone: formatPhone(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Puesto
                      </label>
                      <input
                        value={contactCatalogForm.position}
                        onChange={(e) =>
                          setContactCatalogForm((current) => ({
                            ...current,
                            position: e.target.value,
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
                        value={contactCatalogForm.rfc}
                        onChange={(e) =>
                          setContactCatalogForm({
                            ...contactCatalogForm,
                            rfc: formatRfc(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Cumpleaños
                      </label>
                      <input
                        type="date"
                        value={contactCatalogForm.birthday}
                        onChange={(e) =>
                          setContactCatalogForm((current) => ({
                            ...current,
                            birthday: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>
                  </div>

                  {!editingContact && (
                    <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                      <h4 className="mb-3 font-semibold text-[#0F41A6]">
                        Asociación opcional con empresa
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="mb-1 block text-sm font-semibold text-slate-700">
                            Empresa
                          </label>

                          <div className="relative">
                            <input
                              value={contactCompanySearch}
                              onChange={(e) => {
                                setContactCompanySearch(e.target.value);
                                setContactCompanyId("");
                                setContactIsPrimary(false);
                              }}
                              placeholder="Escribe al menos 3 letras de la empresa"
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                            />

                            {contactCompanySearch.trim().length >= 3 &&
                              !contactCompanyId &&
                              filteredCompaniesForContact.length > 0 && (
                                <div className="absolute z-50 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg max-h-56 overflow-y-auto">
                                  {filteredCompaniesForContact.map(
                                    (company) => (
                                      <button
                                        key={company.id}
                                        type="button"
                                        onClick={() => {
                                          setContactCompanyId(company.id);
                                          setContactCompanySearch(company.name);
                                        }}
                                        className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-[#0540F2]"
                                      >
                                        {company.name}
                                      </button>
                                    ),
                                  )}
                                </div>
                              )}

                            {contactCompanySearch.trim().length >= 3 &&
                              filteredCompaniesForContact.length === 0 &&
                              !contactCompanyId && (
                                <div className="absolute z-50 mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500 shadow-lg">
                                  No se encontraron empresas.
                                </div>
                              )}
                          </div>

                          <p className="mt-1 text-xs text-slate-500">
                            Si seleccionas una empresa, el contacto quedará
                            asociado al guardarlo.
                          </p>
                        </div>

                        <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                          <input
                            type="checkbox"
                            checked={contactIsPrimary}
                            disabled={!contactCompanyId}
                            onChange={(e) =>
                              setContactIsPrimary(e.target.checked)
                            }
                            className="mt-1 h-4 w-4 accent-[#0540F2] disabled:opacity-40"
                          />

                          <div>
                            <p className="text-sm font-semibold text-slate-700">
                              Marcar como contacto principal
                            </p>
                            <p className="text-xs text-slate-500">
                              Solo aplica si seleccionas una empresa.
                            </p>
                          </div>
                        </label>
                      </div>
                    </div>
                  )}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contactCatalogForm.active}
                        onChange={(e) =>
                          setContactCatalogForm((current) => ({
                            ...current,
                            active: e.target.checked,
                          }))
                        }
                        className="mt-1 h-4 w-4 accent-[#0540F2]"
                      />

                      <div>
                        <p className="text-sm font-semibold text-slate-700">
                          Contacto activo
                        </p>
                        <p className="text-xs text-slate-500">
                          Si desmarcas esta opción, el contacto quedará
                          inactivo.
                        </p>
                      </div>
                    </label>
                  </div>
                </>
              )}

              {editingContact && contactModalTab === "empresas" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="mb-4">
                    <h4 className="text-base font-bold text-[#0F41A6]">
                      Empresas vinculadas
                    </h4>
                    <p className="text-sm text-slate-500">
                      Asocia este contacto con una o varias empresas.
                    </p>
                  </div>

                  {loadingContactCompanies ? (
                    <p className="text-sm text-slate-500">
                      Cargando empresas vinculadas...
                    </p>
                  ) : contactCompanies.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 px-3 py-3 text-sm text-slate-500">
                      Este contacto todavía no está vinculado a ninguna empresa.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {contactCompanies.map((company) => (
                        <div
                          key={company.relation_id}
                          className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <p className="font-semibold text-slate-700">
                              {company.company_name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {company.is_primary
                                ? "Contacto principal"
                                : "Contacto vinculado"}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setPrimaryCompanyForContact(
                                  company.relation_id,
                                  company.company_id,
                                )
                              }
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0F41A6]"
                            >
                              {company.is_primary
                                ? "Principal"
                                : "Marcar principal"}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                unlinkCompanyFromContact(
                                  company.relation_id,
                                  company.company_name,
                                )
                              }
                              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600"
                            >
                              Desvincular
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 border-t border-slate-200 pt-4">
                    <label className="mb-1 block text-sm font-semibold text-slate-700">
                      Buscar empresa para vincular
                    </label>

                    <input
                      type="text"
                      value={companySearchForContact}
                      onChange={(e) =>
                        searchCompaniesForContact(e.target.value)
                      }
                      placeholder="Escribe al menos 3 caracteres..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                    />

                    {companyResultsForContact.length > 0 && (
                      <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                        {companyResultsForContact.map((company) => (
                          <button
                            key={company.id}
                            type="button"
                            onClick={() => {
                              setSelectedCompanyForContact(company);
                              setCompanySearchForContact(company.name);
                              setCompanyResultsForContact([]);
                            }}
                            className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm hover:bg-blue-50"
                          >
                            <span className="block font-semibold text-slate-700">
                              {company.name}
                            </span>

                            {(company.rfc ||
                              company.email ||
                              company.phone) && (
                              <span className="block text-xs text-slate-400">
                                {[company.rfc, company.email, company.phone]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={linkCompanyToContact}
                      disabled={!selectedCompanyForContact}
                      className="mt-3 rounded-xl bg-[#0540F2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0F41A6] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Vincular empresa
                    </button>
                    <p className="mt-2 text-xs text-slate-400">
                      Más adelante este buscador mostrará empresas existentes
                      para asociarlas.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowContactModal(false);

                    setEditingContact(null);
                    setEditingContactId(null);

                    setContactCompanies([]);

                    setCompanySearchForContact("");
                    setCompanyResultsForContact([]);
                    setSelectedCompanyForContact(null);
                    setContactCatalogForm({
                      full_name: "",
                      email: "",
                      phone: "",
                      birthday: "",
                      position: "",
                      rfc: "",
                      active: true,
                    });

                    setContactCompanyId("");
                    setContactIsPrimary(false);
                    setContactCompanySearch("");
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={saveContactCatalog}
                  className="rounded-xl bg-[#0540F2] px-5 py-2.5 font-semibold text-white hover:bg-[#0F41A6]"
                >
                  {editingContact ? "Guardar contacto" : "Crear contacto"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                onClick={() => {
                  setShowNewCompanyModal(false);

                  setParentCompanySearch("");
                  setSelectedParentCompanyId(null);
                  setShowParentCompanyResults(false);
                }}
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
                        rfc: formatRfc(e.target.value),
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
                        phone: formatPhone(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Empresa padre
                  </label>

                  <div className="relative">
                    <input
                      type="text"
                      value={parentCompanySearch}
                      onChange={(e) => {
                        setParentCompanySearch(e.target.value);
                        setSelectedParentCompanyId(null);
                        setShowParentCompanyResults(true);
                      }}
                      onFocus={() => setShowParentCompanyResults(true)}
                      placeholder="Buscar empresa padre..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white"
                    />

                    {parentCompanySearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setParentCompanySearch("");
                          setSelectedParentCompanyId(null);
                          setShowParentCompanyResults(false);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        ×
                      </button>
                    )}

                    {showParentCompanyResults &&
                      parentCompanySearch.trim() !== "" && (
                        <div className="absolute z-50 mt-2 max-h-56 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-lg">
                          {items
                            .filter((company) =>
                              company.name
                                ?.toLowerCase()
                                .includes(parentCompanySearch.toLowerCase()),
                            )
                            .map((company) => (
                              <button
                                key={company.id}
                                type="button"
                                onClick={() => {
                                  setSelectedParentCompanyId(company.id);
                                  setParentCompanySearch(company.name);
                                  setShowParentCompanyResults(false);
                                }}
                                className="block w-full px-4 py-3 text-left text-sm hover:bg-blue-50"
                              >
                                <p className="font-semibold text-slate-800">
                                  {company.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {company.rfc || "Sin RFC"}
                                </p>
                              </button>
                            ))}

                          {items.filter((company) =>
                            company.name
                              ?.toLowerCase()
                              .includes(parentCompanySearch.toLowerCase()),
                          ).length === 0 && (
                            <div className="px-4 py-3 text-sm text-slate-500">
                              No se encontraron empresas
                            </div>
                          )}
                        </div>
                      )}

                    <p className="mt-2 text-xs text-slate-500">
                      Si dejas este campo vacío, se guardará como empresa
                      principal.
                    </p>
                  </div>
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
                  onClick={() => {
                    setShowNewCompanyModal(false);

                    setParentCompanySearch("");
                    setSelectedParentCompanyId(null);
                    setShowParentCompanyResults(false);
                  }}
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
                            rfc: formatRfc(e.target.value),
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
                            phone: formatPhone(e.target.value),
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Empresa padre
                      </label>

                      <div className="relative">
                        <input
                          type="text"
                          value={editParentCompanySearch}
                          onChange={(e) => {
                            setEditParentCompanySearch(e.target.value);
                            setEditSelectedParentCompanyId(null);
                            setShowEditParentCompanyResults(true);
                          }}
                          onFocus={() => setShowEditParentCompanyResults(true)}
                          placeholder="Buscar empresa padre..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                        />

                        {editParentCompanySearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditParentCompanySearch("");
                              setEditSelectedParentCompanyId(null);
                              setShowEditParentCompanyResults(false);
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                          >
                            ×
                          </button>
                        )}

                        {showEditParentCompanyResults &&
                          editParentCompanySearch.trim() !== "" && (
                            <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                              {items
                                .filter(
                                  (company) =>
                                    company.id !== selectedCompany?.id &&
                                    company.name
                                      .toLowerCase()
                                      .includes(
                                        editParentCompanySearch.toLowerCase(),
                                      ),
                                )
                                .map((company) => (
                                  <button
                                    key={company.id}
                                    type="button"
                                    onClick={async () => {
                                      if (!selectedCompany) return;

                                      const { error } = await supabase
                                        .from("ticket_companies")
                                        .update({
                                          parent_company_id: company.id,
                                          updated_at: new Date().toISOString(),
                                        })
                                        .eq("id", selectedCompany.id);

                                      if (error) {
                                        showToast(error.message, "error");
                                        return;
                                      }

                                      setEditSelectedParentCompanyId(
                                        company.id,
                                      );
                                      setEditParentCompanySearch(company.name);
                                      setShowEditParentCompanyResults(false);

                                      setSelectedCompany({
                                        ...selectedCompany,
                                        parent_company_id: company.id,
                                      });

                                      await loadItems(activeCatalog);

                                      showToast(
                                        "Empresa padre actualizada.",
                                        "success",
                                      );
                                    }}
                                    className="block w-full px-3 py-2 text-left hover:bg-blue-50"
                                  >
                                    <div className="font-medium">
                                      {company.name}
                                    </div>

                                    {company.rfc && (
                                      <div className="text-xs text-slate-500">
                                        {company.rfc}
                                      </div>
                                    )}
                                  </button>
                                ))}
                            </div>
                          )}
                      </div>

                      <p className="mt-1 text-xs text-slate-400">
                        Si dejas el campo vacío, esta empresa será considerada
                        empresa principal.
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
                  <div className="mb-5">
                    <div className="mb-4">
                      <h4 className="font-bold text-[#0F41A6]">Contactos</h4>
                      <p className="text-sm text-slate-500">
                        Personas asociadas a esta empresa.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                        <h5 className="mb-3 font-semibold text-[#0F41A6]">
                          Asociar contacto existente
                        </h5>

                        <div className="flex flex-col gap-3 md:flex-row">
                          <div className="flex-1">
                            <div className="relative w-full">
                              <input
                                type="text"
                                value={existingContactSearch}
                                onChange={(e) => {
                                  setExistingContactSearch(e.target.value);
                                  setSelectedExistingContact(null);
                                  setSelectedExistingContactId("");
                                  setShowExistingContactResults(true);
                                }}
                                onFocus={() =>
                                  setShowExistingContactResults(true)
                                }
                                placeholder="Buscar contacto por nombre, correo, teléfono, RFC o puesto..."
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                              />

                              {existingContactSearch && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExistingContactSearch("");
                                    setSelectedExistingContact(null);
                                    setSelectedExistingContactId("");
                                    setShowExistingContactResults(false);
                                  }}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                  ×
                                </button>
                              )}

                              {showExistingContactResults &&
                                existingContactSearch.trim().length >= 2 && (
                                  <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                                    {allContacts
                                      .filter(
                                        (contact) =>
                                          !companyContacts.some(
                                            (companyContact) =>
                                              companyContact.id === contact.id,
                                          ),
                                      )
                                      .filter((contact) => {
                                        const search =
                                          existingContactSearch.toLowerCase();

                                        return (
                                          contact.full_name
                                            ?.toLowerCase()
                                            .includes(search) ||
                                          contact.email
                                            ?.toLowerCase()
                                            .includes(search) ||
                                          contact.phone
                                            ?.toLowerCase()
                                            .includes(search) ||
                                          contact.rfc
                                            ?.toLowerCase()
                                            .includes(search) ||
                                          contact.position
                                            ?.toLowerCase()
                                            .includes(search)
                                        );
                                      })
                                      .map((contact) => (
                                        <button
                                          key={contact.id}
                                          type="button"
                                          onClick={() => {
                                            setSelectedExistingContact(contact);
                                            setSelectedExistingContactId(
                                              contact.id,
                                            );
                                            setExistingContactSearch(
                                              contact.full_name,
                                            );
                                            setShowExistingContactResults(
                                              false,
                                            );
                                          }}
                                          className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm hover:bg-blue-50"
                                        >
                                          <span className="block font-semibold text-slate-700">
                                            {contact.full_name}
                                          </span>

                                          <span className="block text-xs text-slate-400">
                                            {[
                                              contact.position,
                                              contact.email,
                                              contact.phone,
                                              contact.rfc,
                                            ]
                                              .filter(Boolean)
                                              .join(" · ") ||
                                              "Sin datos adicionales"}
                                          </span>
                                        </button>
                                      ))}

                                    {allContacts
                                      .filter(
                                        (contact) =>
                                          !companyContacts.some(
                                            (companyContact) =>
                                              companyContact.id === contact.id,
                                          ),
                                      )
                                      .filter((contact) => {
                                        const search =
                                          existingContactSearch.toLowerCase();

                                        return (
                                          contact.full_name
                                            ?.toLowerCase()
                                            .includes(search) ||
                                          contact.email
                                            ?.toLowerCase()
                                            .includes(search) ||
                                          contact.phone
                                            ?.toLowerCase()
                                            .includes(search) ||
                                          contact.rfc
                                            ?.toLowerCase()
                                            .includes(search) ||
                                          contact.position
                                            ?.toLowerCase()
                                            .includes(search)
                                        );
                                      }).length === 0 && (
                                      <div className="px-3 py-2 text-sm text-slate-500">
                                        No se encontraron contactos disponibles.
                                      </div>
                                    )}
                                  </div>
                                )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={associateExistingContact}
                            disabled={!selectedExistingContactId}
                            className="rounded-xl bg-[#0540F2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F41A6] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Asociar
                          </button>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <h5 className="mb-3 font-semibold text-slate-700">
                          Agregar contacto nuevo
                        </h5>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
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
                                  phone: formatPhone(e.target.value),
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
                                  rfc: formatRfc(e.target.value),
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

                        <div className="mt-4 flex justify-end">
                          <button
                            type="button"
                            onClick={addCompanyContact}
                            className="rounded-xl bg-[#0540F2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F41A6]"
                          >
                            Agregar contacto
                          </button>
                        </div>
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
                                        phone: formatPhone(e.target.value),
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
                                        rfc: formatRfc(e.target.value),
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
                                    contact.relation_active === false
                                      ? "bg-green-50 text-green-600"
                                      : "bg-red-50 text-red-600"
                                  }`}
                                >
                                  {contact.relation_active === false
                                    ? "Activar vínculo"
                                    : "Desvincular"}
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
