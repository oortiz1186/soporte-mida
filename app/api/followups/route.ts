import { NextResponse } from "next/server";
import { followupsDb, followupAccess, isAdmin } from "@/app/lib/followupsServer";

export async function GET(request: Request) {
  const auth = await followupAccess(request);
  if (!auth.ok) return auth.response;
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const page = Number(url.searchParams.get("page") || 1);
  if (!Number.isInteger(page) || page < 1 || page > 100000) {
    return NextResponse.json({ error: "Página inválida" }, { status: 400 });
  }
  const validStatuses = ["scheduled", "pending", "in_progress", "completed", "canceled", "needs_assignment"];
  if (status && !validStatuses.includes(status)) {
    return NextResponse.json({ error: "Estatus inválido" }, { status: 400 });
  }
  if ((from && Number.isNaN(Date.parse(from))) || (to && Number.isNaN(Date.parse(to)))) {
    return NextResponse.json({ error: "Fechas inválidas" }, { status: 400 });
  }
  let query = followupsDb.from("ticket_followups")
    .select("id,ticket_id,advisor_user_id,source_closed_at,due_at,status,notification_sent_at,completed_at,next_contact_at,created_at", { count: "exact" });
  if (!isAdmin(auth.advisor.role)) query = query.eq("advisor_user_id", auth.advisor.user_id);
  if (status) query = query.eq("status", status);
  if (from) query = query.gte("due_at", new Date(from).toISOString());
  if (to) query = query.lte("due_at", new Date(to).toISOString());
  const start = (page - 1) * 25;
  const { data, error, count } = await query.order("due_at", { ascending: true }).range(start, start + 24);
  if (error) return NextResponse.json({ error: "No fue posible consultar seguimientos" }, { status: 500 });
  return NextResponse.json({ data, count, page, pageSize: 25 });
}
