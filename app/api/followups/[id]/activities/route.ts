import { NextResponse } from "next/server";
import { followupsDb, followupAccess, isAdmin, allowedMethods, allowedResults } from "@/app/lib/followupsServer";

type Context = { params: Promise<{ id: string }> };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, context: Context) {
  const auth = await followupAccess(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!uuid.test(id)) return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
  const method = body.contact_method;
  const result = body.result;
  const notes = body.notes;
  const next = body.next_contact_at;
  if (typeof method !== "string" || !allowedMethods.includes(method as typeof allowedMethods[number]) ||
      typeof result !== "string" || !allowedResults.includes(result as typeof allowedResults[number]) ||
      typeof notes !== "string" || !notes.trim() || notes.length > 4000 ||
      (next != null && (typeof next !== "string" || Number.isNaN(Date.parse(next))))) {
    return NextResponse.json({ error: "Datos de contacto inválidos" }, { status: 400 });
  }
  let query = followupsDb.from("ticket_followups").select("id,advisor_user_id,status").eq("id", id);
  if (!isAdmin(auth.advisor.role)) query = query.eq("advisor_user_id", auth.advisor.user_id);
  const { data: followup, error: lookupError } = await query.maybeSingle();
  if (lookupError) return NextResponse.json({ error: "Error al validar acceso" }, { status: 500 });
  if (!followup) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  if (["canceled", "completed"].includes(followup.status)) {
    return NextResponse.json({ error: "El seguimiento ya está cerrado" }, { status: 409 });
  }
  // Transacción atómica pendiente: este endpoint se mantiene deshabilitado hasta instalar RPC validada.
  if (process.env.FOLLOWUPS_WRITE_ENABLED !== "true") {
    return NextResponse.json({ error: "Registro en preparación; no se han aplicado cambios" }, { status: 503 });
  }
  return NextResponse.json({ error: "Falta instalar operación atómica de registro" }, { status: 501 });
}
