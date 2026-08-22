import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { encryptText } from "@/app/lib/crypto";
import { requireAdmin } from "@/app/lib/serverAuth";

const supabaseServer = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();

    if (!body.settingId) {
      return NextResponse.json({ error: "Configuración inválida." }, { status: 400 });
    }

    const smtpPort = Number(body.smtpPort || 587);
    if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
      return NextResponse.json({ error: "Puerto SMTP inválido." }, { status: 400 });
    }

    const { data: currentSettings, error: currentError } = await supabaseServer
      .from("system_settings")
      .select("smtp_password")
      .eq("id", body.settingId)
      .maybeSingle();

    if (currentError) {
      return NextResponse.json({ error: currentError.message }, { status: 400 });
    }

    const incomingPassword = String(body.smtpPassword || "");
    const smtpPassword =
      incomingPassword && incomingPassword !== "********"
        ? encryptText(incomingPassword)
        : currentSettings?.smtp_password || null;

    const { error } = await supabaseServer
      .from("system_settings")
      .update({
        email_from: body.emailFrom || null,
        email_from_name: body.emailFromName || null,
        smtp_host: body.smtpHost || null,
        smtp_port: smtpPort,
        smtp_user: body.smtpUser || null,
        smtp_password: smtpPassword,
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
