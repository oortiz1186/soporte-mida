"use client";

import { useState } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  formatPhone,
  formatRfc,
  isValidEmail,
  normalizeText,
} from "@/app/utils/inputFormatters";

export type AssignedCompanyContact = {
  id: string;
  full_name: string;
  email?: string | null;
  email_1?: string | null;
  email_2?: string | null;
  email_3?: string | null;
  phone?: string | null;
  birthday?: string | null;
  position?: string | null;
  rfc?: string | null;
  active?: boolean | null;
  is_primary?: boolean;
};

type CompanyOption = {
  id: string;
  name: string;
  parent_company_id?: string | null;
};

type Props = {
  company: CompanyOption;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  onClose: () => void;
  onContactAssigned: (contact: AssignedCompanyContact) => void;
};

export default function ContactAssignmentModal({
  company,
  showToast,
  onClose,
  onContactAssigned,
}: Props) {
  const [activeTab, setActiveTab] = useState<"new" | "existing">("new");
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);
  const [existingSearch, setExistingSearch] = useState("");
  const [existingContacts, setExistingContacts] = useState<
    AssignedCompanyContact[]
  >([]);
  const [selectedExistingContact, setSelectedExistingContact] =
    useState<AssignedCompanyContact | null>(null);
  const [makePrimary, setMakePrimary] = useState(false);

  const [contactForm, setContactForm] = useState({
    full_name: "",
    email_1: "",
    email_2: "",
    email_3: "",
    phone: "",
    position: "",
    rfc: "",
  });

  async function searchExistingContacts(value: string) {
    setExistingSearch(value);
    setSelectedExistingContact(null);

    const cleanSearch = value.trim();

    if (cleanSearch.length < 3) {
      setExistingContacts([]);
      return;
    }

    setSearching(true);

    const { data, error } = await supabase
      .from("contacts")
      .select(
        "id, full_name, email, email_1, email_2, email_3, phone, birthday, position, rfc, active",
      )
      .eq("active", true)
      .or(
        `full_name.ilike.%${cleanSearch}%,email.ilike.%${cleanSearch}%,email_1.ilike.%${cleanSearch}%,phone.ilike.%${cleanSearch}%,rfc.ilike.%${cleanSearch}%,position.ilike.%${cleanSearch}%`,
      )
      .order("full_name", { ascending: true })
      .limit(10);

    setSearching(false);

    if (error) {
      showToast("No se pudieron buscar los contactos.", "error");
      return;
    }

    setExistingContacts((data || []) as AssignedCompanyContact[]);
  }

  async function assignContactToCompany(contact: AssignedCompanyContact) {
    setSaving(true);

    if (makePrimary) {
      const { error: resetPrimaryError } = await supabase
        .from("contact_companies")
        .update({ is_primary: false })
        .eq("company_id", company.id);

      if (resetPrimaryError) {
        setSaving(false);
        showToast(resetPrimaryError.message, "error");
        return;
      }
    }

    const { data: existingRelation, error: existingRelationError } =
      await supabase
        .from("contact_companies")
        .select("id, active, is_primary")
        .eq("company_id", company.id)
        .eq("contact_id", contact.id)
        .maybeSingle();

    if (existingRelationError) {
      setSaving(false);
      showToast(existingRelationError.message, "error");
      return;
    }

    if (existingRelation) {
      const { error: updateError } = await supabase
        .from("contact_companies")
        .update({
          active: true,
          is_primary: makePrimary ? true : existingRelation.is_primary || false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingRelation.id);

      if (updateError) {
        setSaving(false);
        showToast(updateError.message, "error");
        return;
      }
    } else {
      const { error: insertError } = await supabase
        .from("contact_companies")
        .insert({
          company_id: company.id,
          contact_id: contact.id,
          active: true,
          is_primary: makePrimary,
        });

      if (insertError) {
        setSaving(false);
        showToast(insertError.message, "error");
        return;
      }
    }

    setSaving(false);

    onContactAssigned({
      ...contact,
      is_primary: makePrimary,
      active: contact.active ?? true,
    });

    showToast("Contacto vinculado correctamente.", "success");
  }

  async function createAndAssignContact() {
    const cleanName = normalizeText(contactForm.full_name, 120);

    if (!cleanName) {
      showToast("El nombre del contacto es obligatorio.", "error");
      return;
    }

    if (contactForm.phone && contactForm.phone.length !== 10) {
      showToast("El teléfono debe contener exactamente 10 dígitos.", "error");
      return;
    }

    if (!isValidEmail(contactForm.email_1)) {
      showToast("El correo 1 no es válido.", "error");
      return;
    }

    if (!isValidEmail(contactForm.email_2)) {
      showToast("El correo 2 no es válido.", "error");
      return;
    }

    if (!isValidEmail(contactForm.email_3)) {
      showToast("El correo 3 no es válido.", "error");
      return;
    }

    setSaving(true);

    const { data: contact, error: contactError } = await supabase
      .from("contacts")
      .insert({
        full_name: cleanName,
        email: normalizeText(contactForm.email_1) || null,
        email_1: normalizeText(contactForm.email_1) || null,
        email_2: normalizeText(contactForm.email_2) || null,
        email_3: normalizeText(contactForm.email_3) || null,
        phone: contactForm.phone.trim() || null,
        position: normalizeText(contactForm.position, 100) || null,
        rfc: contactForm.rfc.trim() || null,
        active: true,
      })
      .select(
        "id, full_name, email, email_1, email_2, email_3, phone, birthday, position, rfc, active",
      )
      .single();

    if (contactError || !contact) {
      setSaving(false);
      showToast(contactError?.message || "No se pudo crear el contacto.", "error");
      return;
    }

    if (makePrimary) {
      const { error: resetPrimaryError } = await supabase
        .from("contact_companies")
        .update({ is_primary: false })
        .eq("company_id", company.id);

      if (resetPrimaryError) {
        setSaving(false);
        showToast(resetPrimaryError.message, "error");
        return;
      }
    }

    const { error: relationError } = await supabase
      .from("contact_companies")
      .insert({
        company_id: company.id,
        contact_id: contact.id,
        active: true,
        is_primary: makePrimary,
      });

    setSaving(false);

    if (relationError) {
      showToast(
        "El contacto se creó, pero no se pudo asociar a la empresa.",
        "error",
      );
      return;
    }

    onContactAssigned({
      ...contact,
      is_primary: makePrimary,
    });

    showToast("Contacto creado y vinculado correctamente.", "success");
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 rounded-t-2xl">
          <div>
            <h3 className="text-xl font-bold text-[#0F41A6]">
              Agregar contacto
            </h3>
            <p className="text-sm text-slate-500">
              Empresa seleccionada: <strong>{company.name}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-9 w-9 rounded-full text-2xl font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab("new")}
              className={`rounded-t-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "new"
                  ? "bg-[#0540F2] text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
              }`}
            >
              Crear nuevo
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("existing")}
              className={`rounded-t-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "existing"
                  ? "bg-[#0540F2] text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
              }`}
            >
              Vincular existente
            </button>
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <input
              type="checkbox"
              checked={makePrimary}
              onChange={(e) => setMakePrimary(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#0540F2]"
            />

            <div>
              <p className="text-sm font-semibold text-slate-700">
                Marcar como contacto principal
              </p>
              <p className="text-xs text-slate-500">
                Si lo marcas, los demás contactos de esta empresa dejarán de ser
                principales.
              </p>
            </div>
          </label>

          {activeTab === "new" && (
            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h4 className="mb-3 font-bold text-[#0F41A6]">
                Datos del contacto
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Nombre contacto *
                  </label>
                  <input
                    value={contactForm.full_name}
                    onChange={(e) =>
                      setContactForm((current) => ({
                        ...current,
                        full_name: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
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
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Teléfono
                  </label>
                  <input
                    value={contactForm.phone}
                    maxLength={10}
                    onChange={(e) =>
                      setContactForm((current) => ({
                        ...current,
                        phone: formatPhone(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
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
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Correo 1
                  </label>
                  <input
                    type="email"
                    value={contactForm.email_1}
                    onChange={(e) =>
                      setContactForm((current) => ({
                        ...current,
                        email_1: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Correo 2
                  </label>
                  <input
                    type="email"
                    value={contactForm.email_2}
                    onChange={(e) =>
                      setContactForm((current) => ({
                        ...current,
                        email_2: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Correo 3
                  </label>
                  <input
                    type="email"
                    value={contactForm.email_3}
                    onChange={(e) =>
                      setContactForm((current) => ({
                        ...current,
                        email_3: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
                  />
                </div>
              </div>
            </section>
          )}

          {activeTab === "existing" && (
            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h4 className="mb-3 font-bold text-[#0F41A6]">
                Buscar contacto existente
              </h4>

              <input
                value={existingSearch}
                onChange={(e) => searchExistingContacts(e.target.value)}
                placeholder="Busca por nombre, correo, teléfono, RFC o puesto..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
              />

              {searching && (
                <p className="mt-2 text-sm text-slate-500">Buscando...</p>
              )}

              {existingSearch.trim().length >= 3 &&
                !searching &&
                existingContacts.length === 0 && (
                  <p className="mt-2 rounded-xl bg-white px-3 py-3 text-sm text-slate-500">
                    No se encontraron contactos.
                  </p>
                )}

              {existingContacts.length > 0 && (
                <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                  {existingContacts.map((contact) => {
                    const isSelected = selectedExistingContact?.id === contact.id;

                    return (
                      <button
                        key={contact.id}
                        type="button"
                        onClick={() => {
                          setSelectedExistingContact(contact);
                          setExistingSearch(contact.full_name);
                        }}
                        className={`block w-full border-b border-slate-100 px-3 py-3 text-left text-sm hover:bg-blue-50 ${
                          isSelected ? "bg-blue-50" : "bg-white"
                        }`}
                      >
                        <span className="block font-semibold text-slate-700">
                          {contact.full_name}
                        </span>

                        {(contact.position ||
                          contact.email_1 ||
                          contact.email ||
                          contact.phone) && (
                          <span className="block text-xs text-slate-400">
                            {[
                              contact.position,
                              contact.email_1 || contact.email,
                              contact.phone,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-2.5 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            {activeTab === "new" ? (
              <button
                type="button"
                onClick={createAndAssignContact}
                disabled={saving}
                className="rounded-xl bg-[#0540F2] px-5 py-2.5 font-semibold text-white hover:bg-[#0F41A6] disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Crear y vincular"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!selectedExistingContact) {
                    showToast("Selecciona un contacto existente.", "error");
                    return;
                  }

                  assignContactToCompany(selectedExistingContact);
                }}
                disabled={saving || !selectedExistingContact}
                className="rounded-xl bg-[#0540F2] px-5 py-2.5 font-semibold text-white hover:bg-[#0F41A6] disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Vincular contacto"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
