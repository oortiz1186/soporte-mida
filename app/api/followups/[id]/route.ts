import { NextResponse } from "next/server";
import { followupsDb, followupAccess, isAdmin } from "@/app/lib/followupsServer";

type Context = { params: Promise<{ id: string }> };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request, context: Context) {
  const auth = await followupAccess(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!uuid.test(id)) return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  let query = followupsDb.from("ticket_followups").select("*").eq("id", id);
  if (!isAdmin(auth.advisor.role)) query = query.eq("advisor_user_id", auth.advisor.user_id);
  const { data, error } = await query.maybeSingle();
  if (error) return NextResponse.json({ error: "Error al consultar" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  const { data: activities, error: activitiesError } = await followupsDb.from("ticket_followup_activities")
    .select("id,actor_user_id,contacted_at,contact_method,result,notes,next_contact_at,created_at")
    .eq("followup_id", id).order("contacted_at", { ascending: false });
  if (activitiesError) return NextResponse.json({ error: "Error al consultar historial" }, { status: 500 });
  return NextResponse.json({ data, activities });
}
