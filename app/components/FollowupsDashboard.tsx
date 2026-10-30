"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/app/lib/supabase";

type Followup = {
  id: string;
  ticket_id: string;
  advisor_user_id: string | null;
  due_at: string;
  status: string;
  completed_at: string | null;
};
type Detail = { data: Followup; activities: Array<{
  id: string; contacted_at: string; contact_method: string; result: string; notes: string;
}> };
const statusLabel: Record<string,string> = {
  scheduled: "Programado", pending: "Pendiente", in_progress: "En proceso",
  completed: "Completado", canceled: "Cancelado", needs_assignment: "Sin asesor",
};
const resultLabel: Record<string,string> = {
  working_ok: "Todo funciona", opportunity: "Oportunidad comercial",
  new_issue: "Nuevo problema", no_answer: "Sin respuesta",
  not_interested: "No interesado", other: "Otro",
};

async function api(path: string) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Inicia sesión para consultar seguimientos.");
  const response = await fetch(path, { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
  const json = await response.json();
  if (!response.ok) throw new Error(json.error || "Error de consulta");
  return json;
}

export default function FollowupsDashboard() {
  const [method, setMethod] = useState("phone");
  const [result, setResult] = useState("working_ok");
  const [notes, setNotes] = useState("");
  const [nextContact, setNextContact] = useState("");
  const [saving, setSaving] = useState(false);
  const writeEnabled = process.env.NEXT_PUBLIC_FOLLOWUPS_WRITE_UI_ENABLED === "true";
  const [rows, setRows] = useState<Followup[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await api(`/api/followups?page=${page}${filter ? `&status=${filter}` : ""}`);
      setRows(result.data || []); setCount(result.count || 0);
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); }
    finally { setLoading(false); }
  }, [page, filter]);
  useEffect(() => {
    // Defer the async fetch to avoid a synchronous state update inside the effect.
    const controller = new AbortController();
    Promise.resolve().then(() => { if (!controller.signal.aborted) void refresh(); });
    return () => controller.abort();
  }, [refresh]);
  async function open(id: string) {
    setError("");
    try { setSelected(await api(`/api/followups/${id}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Error"); }
  }
  async function saveActivity() {
    if (!selected || !notes.trim() || saving) return;
    if (result === "no_answer" && !nextContact) {
      setError("Indica la fecha del próximo intento."); return;
    }
    if (nextContact && (!Number.isFinite(new Date(nextContact).getTime()) || new Date(nextContact).getTime() <= Date.now())) {
      setError("La fecha del próximo contacto debe ser futura."); return;
    }
    setSaving(true); setError("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Sesión expirada");
      const response = await fetch(`/api/followups/${selected.data.id}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          contact_method: method, result, notes,
          next_contact_at: nextContact ? new Date(nextContact).toISOString() : null,
        }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "No se pudo guardar");
      setNotes(""); setNextContact("");
      await open(selected.data.id);
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); }
    finally { setSaving(false); }
  }
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-bold text-slate-900">Seguimiento post-soporte</h2>
        <p className="text-sm text-slate-500">Recordatorios a seis meses por ticket cerrado</p></div>
      <button onClick={() => void refresh()} className="rounded-lg border px-3 py-2 text-sm">Actualizar</button>
    </div>
    <div className="flex flex-wrap gap-2">
      <select aria-label="Filtrar por estado" value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }}
        className="rounded-lg border bg-white p-2 text-sm">
        <option value="">Todos</option>
        {Object.entries(statusLabel).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">Total: {count}</span>
    </div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <p>Cargando...</p> : <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>
        <th className="p-3">Ticket</th><th className="p-3">Vencimiento</th><th className="p-3">Estado</th><th className="p-3">Acción</th>
      </tr></thead><tbody>{rows.map(item => <tr key={item.id} className="border-t">
        <td className="p-3 font-mono">{item.ticket_id.slice(0,8)}…</td>
        <td className="p-3">{new Date(item.due_at).toLocaleDateString("es-MX")}</td>
        <td className="p-3">{statusLabel[item.status] || item.status}</td>
        <td className="p-3"><button onClick={() => void open(item.id)} className="text-blue-700 underline">Ver historial</button></td>
      </tr>)}</tbody></table>
      {!rows.length && <p className="p-5 text-center text-sm text-slate-500">No hay seguimientos disponibles.</p>}
    </div>}
    <div className="flex items-center gap-3">
      <button disabled={page === 1} onClick={() => setPage(p=>p-1)} className="rounded border px-3 py-1 disabled:opacity-40">Anterior</button>
      <span className="text-sm">Página {page}</span>
      <button disabled={page * 25 >= count} onClick={() => setPage(p=>p+1)} className="rounded border px-3 py-1 disabled:opacity-40">Siguiente</button>
    </div>
    {selected && <div className="rounded-xl border bg-white p-5">
      <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Detalle del seguimiento</h3>
        <button onClick={() => setSelected(null)} className="text-sm text-blue-700">Cerrar</button></div>
      <p className="mt-2 text-sm">Ticket: {selected.data.ticket_id}</p>
      <p className="text-sm">Estado: {statusLabel[selected.data.status] || selected.data.status}</p>
      <h4 className="mt-4 font-semibold">Historial de contactos</h4>
      {selected.activities.length ? <ul className="mt-2 space-y-2">{selected.activities.map(a =>
        <li key={a.id} className="rounded-lg bg-slate-50 p-3 text-sm">
          {new Date(a.contacted_at).toLocaleString("es-MX")} · {a.contact_method} · {resultLabel[a.result] || a.result}
          <p className="mt-1 whitespace-pre-wrap">{a.notes}</p>
        </li>)}</ul> : <p className="mt-2 text-sm text-slate-500">Todavía no hay contactos registrados.</p>}
      {writeEnabled ? <div className="mt-5 space-y-3 border-t pt-4">
        <h4 className="font-semibold">Registrar contacto</h4>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">Medio
            <select value={method} onChange={e=>setMethod(e.target.value)} className="mt-1 block w-full rounded border p-2">
              <option value="phone">Teléfono</option><option value="whatsapp">WhatsApp</option>
              <option value="email">Correo</option><option value="other">Otro</option>
            </select>
          </label>
          <label className="text-sm">Resultado
            <select value={result} onChange={e=>setResult(e.target.value)} className="mt-1 block w-full rounded border p-2">
              {Object.entries(resultLabel).map(([key,label])=><option key={key} value={key}>{label}</option>)}
            </select>
          </label>
        </div>
        <label className="block text-sm">Comentarios
          <textarea value={notes} maxLength={4000} onChange={e=>setNotes(e.target.value)}
            className="mt-1 w-full rounded border p-2" rows={3} placeholder="¿Qué respondió el cliente?"/>
        </label>
        <label className="block text-sm">Próximo contacto {result==="no_answer"?"(obligatorio)": "(opcional)"}
          <input type="datetime-local" value={nextContact} onChange={e=>setNextContact(e.target.value)}
            className="mt-1 block w-full rounded border p-2"/>
        </label>
        <button disabled={saving || !notes.trim() || (result==="no_answer" && !nextContact) ||
          ["completed","canceled","needs_assignment"].includes(selected.data.status)}
          onClick={()=>void saveActivity()} className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-40">
          {saving ? "Guardando..." : "Guardar seguimiento"}
        </button>
      </div> : <p className="mt-4 text-xs text-amber-700">Registro de actividades desactivado hasta completar las pruebas.</p>}
    </div>}
  </section>;
}
