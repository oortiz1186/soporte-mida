import { requireFollowupAdmin } from "@/app/lib/followups/authorization";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(request: Request) {
  try {
    if (!await requireFollowupAdmin(request)) return NextResponse.json({error:'No autorizado'},{status:403});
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
      host: smtpHost,
      port: Number(smtpPort),
      secure: Boolean(smtpSecure),
      auth: {
        user: smtpUser,
        pass: finalPassword,
      },
    });

    await transporter.sendMail({
      from: `"${emailFromName || "Soporte MIDA"}" <${emailFrom}>`,
      to,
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