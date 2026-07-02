import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import { decryptText } from "@/app/lib/crypto";

const supabaseServer = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);
type EmailType = "created" | "comment" | "status" | "closed";

const statusLabels: Record<number, string> = {
  1: "Abierto",
  2: "En proceso",
  3: "Cerrado",
};

function getEmailSubject(type: EmailType, ticketNumber?: string) {
  const ticket = ticketNumber ? ` ${ticketNumber}` : "";

  if (type === "created") return `[MIDA] Ticket${ticket} registrado`;
  if (type === "comment") return `[MIDA] Nuevo seguimiento en ticket${ticket}`;
  if (type === "status") return `[MIDA] Actualización de ticket${ticket}`;
  if (type === "closed") return `[MIDA] Ticket${ticket} cerrado`;

  return `[MIDA] Actualización de ticket${ticket}`;
}
function emailLayout(title: string, content: string) {
  return `
    <html lang="es">
      <body style="margin:0; padding:0; background:#f4f6fb; font-family:Arial, sans-serif; color:#0F41A6;">
        <div style="max-width:720px; margin:0 auto; padding:24px;">
          <div style="background:#ffffff; border-radius:16px; overflow:hidden; border:1px solid #e5e7eb;">
            <div style="background:#ffffff; padding:24px; text-align:center; border-bottom:4px solid #0540F2;">
              <img src="https://soporte-mida.vercel.app/logo-mida.png" alt="MIDA" width="180" style="display:block; margin:0 auto; max-width:180px; height:auto;"/>
              <p style="color:#0F41A6; margin:12px 0 0; font-size:14px;">Sistema de Soporte MIDA</p>
            </div>

            <div style="padding:28px;">
              <h2 style="margin-top:0; color:#0F41A6;">${title}</h2>
              ${content}
            </div>

            <div style="padding:18px 28px; background:#F2F2F2; color:#4b5563; font-size:12px;">
              <p style="margin:0;">Este correo es informativo. Por favor no respondas directamente a este mensaje.</p>
              <p style="margin:6px 0 0;">© Soporte MIDA</p>
            </div>
          </div>
        </div>
      </body>
    </html>
  `;
}

function buildHtml(body: any) {
  const ticketNumber = body.ticketNumber || "Sin folio";

  if (body.type === "created") {
    return emailLayout(
      "Ticket registrado correctamente",
      `
      <p style="font-size:15px; color:#374151;">Hola ${body.contactName || "cliente"},</p>

      <p style="font-size:15px; color:#374151;">
        Tu asesor de MIDA registró un ticket de soporte para dar seguimiento a tu solicitud.
      </p>

      <div style="background:#F2F2F2; padding:16px; border-radius:12px; margin:20px 0;">
        <p><strong>Ticket:</strong> ${ticketNumber}</p>
        <p><strong>Empresa:</strong> ${body.companyName || "-"}</p>
        <p><strong>Contacto:</strong> ${body.contactName || ""}</p>
        <p><strong>Sistema:</strong> ${body.system || "-"}</p>
        <p><strong>Asunto:</strong> ${body.subject || "-"}</p>
        <p><strong>Asesor:</strong> ${body.advisorName || "-"}</p>
      </div>

      <p style="font-size:15px; color:#374151;"><strong>Descripción:</strong></p>
      <p style="font-size:15px; color:#374151;">${body.description || "-"}</p>
    `,
    );
  }

  if (body.type === "comment") {
    return emailLayout(
      "Nuevo seguimiento en tu ticket",
      `
      <p style="font-size:15px; color:#374151;">
        Hola ${body.contactName || "cliente"},
      </p>

      <p style="font-size:15px; color:#374151;">
        Tu asesor agregó un nuevo comentario o avance a tu ticket.
      </p>

      <div style="background:#F2F2F2; padding:16px; border-radius:12px; margin:20px 0;">
        <p><strong>Ticket:</strong> ${ticketNumber}</p>
        <p><strong>Empresa:</strong> ${body.companyName || "-"}</p>
        <p><strong>Contacto:</strong> ${body.contactName || ""}</p>
        <p><strong>Asunto:</strong> ${body.subject || "-"}</p>
        <p><strong>Asesor:</strong> ${body.advisorName || "-"}</p>
      </div>

      <p><strong>Comentario:</strong></p>
      <p>${body.comment || "-"}</p>
    `,
    );
  }

  if (body.type === "status") {
    return emailLayout(
      "Actualización de estatus",
      `
      <p style="font-size:15px; color:#374151;">
        Hola ${body.contactName || "cliente"},
      </p>

      <p style="font-size:15px; color:#374151;">
        Tu ticket tuvo un cambio de estatus.
      </p>

      <div style="background:#F2F2F2; padding:16px; border-radius:12px; margin:20px 0;">
        <p><strong>Ticket:</strong> ${ticketNumber}</p>
        <p><strong>Empresa:</strong> ${body.companyName || "-"}</p>
        <p><strong>Contacto:</strong> ${body.contactName || ""}</p>
        <p><strong>Asunto:</strong> ${body.subject || "-"}</p>
        <p><strong>Estatus anterior:</strong> ${body.previousStatus || "-"}</p>
        <p><strong>Nuevo estatus:</strong> ${body.newStatus || "-"}</p>
        <p><strong>Asesor:</strong> ${body.advisorName || "-"}</p>
      </div>
    `,
    );
  }

  if (body.type === "closed") {
    return emailLayout(
      "Ticket cerrado",
      `
      <p style="font-size:15px; color:#374151;">
        Hola ${body.contactName || "cliente"},
      </p>

      <p style="font-size:15px; color:#374151;">
        Tu ticket de soporte ha sido cerrado.
      </p>

      <div style="background:#F2F2F2; padding:16px; border-radius:12px; margin:20px 0;">
        <p><strong>Ticket:</strong> ${ticketNumber}</p>
        <p><strong>Empresa:</strong> ${body.companyName || "-"}</p>
        <p><strong>Contacto:</strong> ${body.contactName || ""}</p>
        <p><strong>Asunto:</strong> ${body.subject || "-"}</p>
        <p><strong>Asesor:</strong> ${body.advisorName || "-"}</p>
      </div>

      <p><strong>Solución:</strong></p>
      <p>${body.solution || "El ticket fue cerrado por el asesor."}</p>

      <p><strong>Observaciones:</strong></p>
      <p>${body.observations || "-"}</p>

      <p style="margin-top:20px;">
        Gracias por contactar a Soporte MIDA.
      </p>
    `,
    );
  }

  return `
    <div lang="es" style="font-family: Arial, sans-serif; color: #0F41A6;">
      <h2>Actualización de ticket</h2>
      <p>Tu ticket ${ticketNumber} tuvo una actualización.</p>
    </div>
  `;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    console.log("TIPO EMAIL:", body.type);

    const email1 = body.email1 || body.email || "";
    const email2 = body.email2 || "";
    const email3 = body.email3 || "";

    const recipients = [
      ...email1.split(";"),
      ...email2.split(";"),
      ...email3.split(";"),
    ]
      .map((e) => e.trim())
      .filter(Boolean);

    const uniqueRecipients = [...new Set(recipients)];

    if (uniqueRecipients.length === 0) {
      return NextResponse.json(
        { error: "No se recibió ningún correo del cliente." },
        { status: 400 },
      );
    }

    const { data: settings, error: settingsError } = await supabaseServer
      .from("system_settings")
      .select(
        "email_from, email_from_name, smtp_host, smtp_port, smtp_user, smtp_password, smtp_secure",
      )
      .limit(1)
      .maybeSingle();

    if (settingsError || !settings) {
      return NextResponse.json(
        { error: "No se pudo cargar la configuración de correo." },
        { status: 500 },
      );
    }

    if (
      !settings.email_from ||
      !settings.smtp_host ||
      !settings.smtp_port ||
      !settings.smtp_user ||
      !settings.smtp_password
    ) {
      return NextResponse.json(
        { error: "Falta configurar el correo SMTP en Configuración." },
        { status: 500 },
      );
    }

    const transporter = nodemailer.createTransport({
      host: settings.smtp_host,
      port: Number(settings.smtp_port),
      secure: Boolean(settings.smtp_secure),
      auth: {
        user: settings.smtp_user,
        pass: decryptText(settings.smtp_password),
      },
    });

    await transporter.sendMail({
      from: settings.email_from_name
        ? `"${settings.email_from_name}" <${settings.email_from}>`
        : settings.email_from,

      to: uniqueRecipients,

      replyTo: body.advisorEmail || undefined,

      subject: getEmailSubject(body.type, body.ticketNumber),

      html: buildHtml(body),
    });

    return NextResponse.json({
      message: "Correo enviado correctamente.",
    });
  } catch (error) {
    console.error("SMTP ERROR:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Error inesperado al enviar correo.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
