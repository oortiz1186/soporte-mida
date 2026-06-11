"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type CatalogItem = {
  id: string;
  name: string;
  active: boolean;
};

type CatalogConfig = {
  title: string;
  description: string;
  table: "ticket_companies" | "ticket_systems" | "ticket_contact_channels";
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
};

export default function CatalogsManager({ showToast, hideHeader }: Props) {
  const [activeCatalog, setActiveCatalog] = useState<CatalogConfig>(
    catalogs[0],
  );

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [newValue, setNewValue] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadItems(activeCatalog);
  }, [activeCatalog]);

  async function loadItems(catalog: CatalogConfig) {
    setLoading(true);

    const { data, error } = await supabase
      .from(catalog.table)
      .select("id, name, active")
      .order("name", { ascending: true });

    setLoading(false);

    if (error) {
      showToast("No se pudo cargar el catálogo.", "error");
      return;
    }

    setItems(data || []);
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
  }

  async function saveEdit(item: CatalogItem) {
    const cleanValue = editingValue.trim();

    if (!cleanValue) {
      showToast("El nombre no puede estar vacío.", "error");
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

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3 h-fit">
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
                className={`w-full text-left px-4 py-3 rounded-xl transition ${
                  isActive
                    ? "bg-[#0540F2] text-white"
                    : "text-slate-600 hover:bg-blue-50 hover:text-[#0540F2]"
                }`}
              >
                <p className="font-semibold">{catalog.title}</p>
                <p
                  className={`text-xs ${
                    isActive ? "text-white/80" : "text-slate-400"
                  }`}
                >
                  {catalog.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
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
              onClick={addItem}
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
                            setEditingId(item.id);
                            setEditingValue(item.name);
                          }}
                          className="px-3 py-2 rounded-lg border border-slate-200 text-[#0F41A6] text-sm font-semibold"
                        >
                          Editar
                        </button>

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
      </div>
    </div>
  );
}
