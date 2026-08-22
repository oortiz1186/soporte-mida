import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { requireAdmin } from "@/app/lib/serverAuth";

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
      savedSmtpPassword,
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

    const finalPassword =
      smtpPassword && smtpPassword !== "********"
        ? smtpPassword
        : savedSmtpPassword;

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
