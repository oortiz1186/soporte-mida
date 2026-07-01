"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  formatPhone,
  formatRfc,
  isValidEmail,
  normalizeText,
} from "@/app/utils/inputFormatters";

export type CompanyOption = {
  id: string;
  name: string;
  parent_company_id?: string | null;
};

export type CreatedCompanyContact = {
  id: string;
  full_name: string;
  email?: string | null;
  email_1?: string | null;
  email_2?: string | null;
  email_3?: string | null;
  phone?: string | null;
  position?: string | null;
  rfc?: string | null;
  active?: boolean | null;
  is_primary?: boolean;
};

type Props = {
  initialCompanyName?: string;
  companies: CompanyOption[];
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  onClose: () => void;
  onCreated: (company: CompanyOption, contact: CreatedCompanyContact) => void;
};

export default function CompanyCreateModal({
  initialCompanyName = "",
  companies,
  showToast,
  onClose,
  onCreated,
}: Props) {
  const [saving, setSaving] = useState(false);
  const [parentCompanySearch, setParentCompanySearch] = useState("");
  const [selectedParentCompanyId, setSelectedParentCompanyId] = useState<
    string | null
  >(null);
  const [showParentCompanyResults, setShowParentCompanyResults] =
    useState(false);

  const [companyForm, setCompanyForm] = useState({
    name: "",
    rfc: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });

  const [contactForm, setContactForm] = useState({
    full_name: "",
    email_1: "",
    email_2: "",
    email_3: "",
    phone: "",
    position: "",
    rfc: "",
  });

  useEffect(() => {
    setCompanyForm((current) => ({
      ...current,
      name: initialCompanyName,
    }));
  }, [initialCompanyName]);

  async function saveCompanyAndContact() {
    const cleanCompanyName = normalizeText(companyForm.name, 150);
    const cleanContactName = normalizeText(contactForm.full_name, 120);

    if (!cleanCompanyName) {
      showToast("El nombre de la empresa es obligatorio.", "error");
      return;
    }

    if (!cleanContactName) {
      showToast("El nombre del contacto es obligatorio.", "error");
      return;
    }

    if (companyForm.phone && companyForm.phone.length !== 10) {
      showToast(
        "El teléfono general debe contener exactamente 10 dígitos.",
        "error",
      );
      return;
    }

    if (contactForm.phone && contactForm.phone.length !== 10) {
      showToast(
        "El teléfono del contacto debe contener exactamente 10 dígitos.",
        "error",
      );
      return;
    }

    if (!isValidEmail(companyForm.email)) {
      showToast("El correo general de la empresa no es válido.", "error");
      return;
    }

    if (!isValidEmail(contactForm.email_1)) {
      showToast("El correo 1 del contacto no es válido.", "error");
      return;
    }

    if (!isValidEmail(contactForm.email_2)) {
      showToast("El correo 2 del contacto no es válido.", "error");
      return;
    }

    if (!isValidEmail(contactForm.email_3)) {
      showToast("El correo 3 del contacto no es válido.", "error");
      return;
    }

    setSaving(true);

    const { data: existingCompany, error: existingError } = await supabase
      .from("ticket_companies")
      .select("id, name, parent_company_id")
      .ilike("name", cleanCompanyName)
      .maybeSingle();

    if (existingError) {
      setSaving(false);
      showToast(existingError.message, "error");
      return;
    }

    if (existingCompany) {
      setSaving(false);
      showToast(
        "Esa empresa ya existe. Selecciónala desde el buscador.",
        "info",
      );
      return;
    }

    const { data: company, error: companyError } = await supabase
      .from("ticket_companies")
      .insert({
        name: cleanCompanyName,
        active: true,
        rfc: companyForm.rfc.trim() || null,
        email: normalizeText(companyForm.email) || null,
        phone: companyForm.phone.trim() || null,
        parent_company_id: selectedParentCompanyId || null,
        address: normalizeText(companyForm.address, 300) || null,
        notes: normalizeText(companyForm.notes, 1000) || null,
      })
      .select("id, name, parent_company_id")
      .single();

    if (companyError || !company) {
      setSaving(false);
      showToast(
        companyError?.message || "No se pudo crear la empresa.",
        "error",
      );
      return;
    }

    const { data: contact, error: contactError } = await supabase
      .from("contacts")
      .insert({
        full_name: cleanContactName,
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
        "id, full_name, email, email_1, email_2, email_3, phone, position, rfc, active",
      )
      .single();

    if (contactError || !contact) {
      setSaving(false);
      showToast(
        contactError?.message ||
          "La empresa se creó, pero no se pudo crear el contacto.",
        "error",
      );
      return;
    }

    const { error: relationError } = await supabase
      .from("contact_companies")
      .insert({
        company_id: company.id,
        contact_id: contact.id,
        active: true,
        is_primary: true,
      });

    if (relationError) {
      setSaving(false);
      showToast(
        "La empresa y el contacto se crearon, pero no se pudieron relacionar.",
        "error",
      );
      return;
    }

    setSaving(false);

    showToast("Empresa y contacto creados correctamente.", "success");

    onCreated(company, {
      ...contact,
      is_primary: true,
    });
  }

  const parentMatches =
    parentCompanySearch.trim().length >= 3
      ? companies.filter((company) =>
          company.name
            .toLowerCase()
            .includes(parentCompanySearch.trim().toLowerCase()),
        )
      : [];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 rounded-t-2xl">
          <div>
            <h3 className="text-xl font-bold text-[#0F41A6]">Nueva empresa</h3>
            <p className="text-sm text-slate-500">
              Registra la empresa, define si depende de otra y captura su
              contacto principal.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full text-2xl font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        </div>

        <div className="space-y-6 p-6">
          <section>
            <h4 className="mb-3 font-bold text-[#0F41A6]">
              Datos de la empresa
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

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Empresa padre / dependencia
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
                    placeholder="Busca una empresa padre si esta empresa depende de otra. Si lo dejas vacío, se guardará como empresa principal."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700 outline-none focus:ring-2 focus:ring-[#0540F2]"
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
                    parentCompanySearch.trim().length >= 3 && (
                      <div className="absolute z-50 mt-2 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                        {parentMatches.map((company) => (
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
                          </button>
                        ))}

                        {parentMatches.length === 0 && (
                          <div className="px-4 py-3 text-sm text-slate-500">
                            No se encontraron empresas
                          </div>
                        )}
                      </div>
                    )}
                </div>

                <p className="mt-1 text-xs text-slate-400">
                  Si no seleccionas empresa padre, se guardará como empresa
                  principal.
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
                  rows={2}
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
          </section>

          <section className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
            <h4 className="mb-3 font-bold text-[#0F41A6]">
              Contacto principal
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
                  Teléfono contacto
                </label>
                <input
                  value={contactForm.phone}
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
                  RFC contacto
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

            <p className="mt-3 text-xs text-slate-500">
              Este contacto quedará relacionado con la empresa como contacto
              principal.
            </p>
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-2.5 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={saveCompanyAndContact}
              disabled={saving}
              className="rounded-xl bg-[#0540F2] px-5 py-2.5 font-semibold text-white hover:bg-[#0F41A6] disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar empresa y contacto"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
