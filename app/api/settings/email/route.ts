import { requireFollowupAdmin } from "@/app/lib/followups/authorization";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { encryptText } from "@/app/lib/crypto";

const supabaseServer = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function GET(request: Request) {
 const a=await requireFollowupAdmin(request); if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const {data,error}=await a.db.from("system_settings").select("smtp_password").limit(1).single();
 return error?NextResponse.json({error:"Configuración no disponible"},{status:500}):NextResponse.json({hasPassword:Boolean(data.smtp_password)});
}
export async function POST(request: Request) {
  try {
    if (!await requireFollowupAdmin(request)) return NextResponse.json({error:'No autorizado'},{status:403});
    const body = await request.json();

    const {data:existing,error:readError}=await supabaseServer.from("system_settings").select("smtp_password").eq("id",body.settingId).single();
    if(readError||!existing)return NextResponse.json({error:"Configuración no disponible"},{status:400});
    const smtpPassword=body.smtpPassword==="********"?existing.smtp_password:encryptText(body.smtpPassword||"");

    const { error } = await supabaseServer
      .from("system_settings")
      .update({
        email_from: body.emailFrom || null,
        email_from_name: body.emailFromName || null,
        smtp_host: body.smtpHost || null,
        smtp_port: Number(body.smtpPort || 587),
        smtp_user: body.smtpUser || null,
        smtp_password: smtpPassword || null,
        smtp_secure: Boolean(body.smtpSecure),
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.settingId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      message: "Configuración de correo guardada correctamente.",
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo guardar la configuración de correo.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}