import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import { decryptText } from "@/app/lib/crypto";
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

    const {
      to,
      emailFrom,
      emailFromName,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPassword,
      smtpSecure,
    } = body;

    if (!to || !emailFrom || !smtpHost || !smtpPort || !smtpUser) {
      return NextResponse.json(
        { error: "Faltan datos SMTP para enviar la prueba." },
        { status: 400 },
      );
    }

    const port = Number(smtpPort);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return NextResponse.json({ error: "Puerto SMTP inválido." }, { status: 400 });
    }

    let finalPassword =
      smtpPassword && smtpPassword !== "********" ? String(smtpPassword) : "";

    if (!finalPassword) {
      const { data: settings, error: settingsError } = await supabaseServer
        .from("system_settings")
        .select("smtp_password")
        .limit(1)
        .maybeSingle();

      if (settingsError) {
        return NextResponse.json(
          { error: "No se pudo cargar la contraseña SMTP guardada." },
          { status: 500 },
        );
      }

      if (settings?.smtp_password) {
        finalPassword = decryptText(settings.smtp_password);
      }
    }

    if (!finalPassword) {
      return NextResponse.json(
        { error: "Falta la contraseña SMTP." },
        { status: 400 },
      );
    }

    const transporter = nodemailer.createTransport({
      host: String(smtpHost).trim(),
      port,
      secure: Boolean(smtpSecure),
      auth: {
        user: String(smtpUser).trim(),
        pass: finalPassword,
      },
    });

    await transporter.sendMail({
      from: `"${emailFromName || "Soporte MIDA"}" <${emailFrom}>`,
      to: String(to).trim(),
      subject: "Prueba SMTP - Soporte MIDA",
      html: `
        <div style="font-family: Arial, sans-serif; color: #1e293b;">
          <h2>Prueba SMTP exitosa</h2>
          <p>La configuración SMTP de Soporte MIDA funciona correctamente.</p>
        </div>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("SMTP test error:", error);

    return NextResponse.json(
      { error: "No se pudo enviar el correo de prueba." },
      { status: 500 },
    );
  }
}
