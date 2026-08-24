import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { decryptText } from "@/app/lib/crypto";
import { syncContpaqiEntity } from "@/app/lib/contpaqiSyncServer";
import { requireAdmin } from "@/app/lib/serverAuth";
import nodemailer from "nodemailer";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

function generateTempPassword() {
  return `Mida-${crypto.randomBytes(12).toString("base64url")}!`;
}

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

async function sendAdvisorWelcomeEmail(params: {
  to: string;
  name: string;
  tempPassword: string;
}) {
  const { data: settings, error: settingsError } = await supabaseAdmin
    .from("system_settings")
    .select(
      "email_from, email_from_name, smtp_host, smtp_port, smtp_user, smtp_password, smtp_secure",
    )
    .limit(1)
    .maybeSingle();

  if (settingsError || !settings) {
    throw new Error("No se pudo cargar la configuración de correo.");
  }

  if (
    !settings.email_from ||
    !settings.smtp_host ||
    !settings.smtp_port ||
    !settings.smtp_user ||
    !settings.smtp_password
  ) {
    throw new Error("Falta configurar el correo SMTP en Configuración.");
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
    to: params.to,
    subject: "Acceso a Soporte MIDA",
    html: `
      <div style="font-family: Arial, sans-serif; color: #1e293b;">
        <h2>Acceso a Soporte MIDA</h2>
        <p>Hola ${escapeHtml(params.name)},</p>
        <p>Se ha creado tu acceso al sistema <strong>Soporte MIDA</strong>.</p>
        <div style="background:#F2F2F2; padding:16px; border-radius:12px; margin:20px 0;">
          <p><strong>Usuario:</strong> ${escapeHtml(params.to)}</p>
          <p><strong>Contraseña temporal:</strong> ${escapeHtml(params.tempPassword)}</p>
        </div>
        <p>Inicia sesión aquí:</p>
        <p><a href="https://soporte.mida.mx/login" target="_blank" rel="noreferrer">https://soporte.mida.mx/login</a></p>
        <p>Te recomendamos cambiar tu contraseña después de iniciar sesión.</p>
        <p>Saludos,<br/>Equipo MIDA</p>
      </div>
    `,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const { id, user_id, name, email, role } = body;

    if (!id || !name || !email || !role || !["admin", "soporte"].includes(role)) {
      return NextResponse.json(
        { error: "Faltan datos válidos del asesor." },
        { status: 400 },
      );
    }

    const normalizedName = String(name).trim();
    const normalizedEmail = String(email).trim().toLowerCase();
    let finalUserId = user_id || null;
    let tempPassword: string | null = null;
    let userCreated = false;

    if (finalUserId) {
      const { error: userError } =
        await supabaseAdmin.auth.admin.updateUserById(finalUserId, {
          email: normalizedEmail,
          user_metadata: { name: normalizedName, role },
        });

      if (userError) {
        return NextResponse.json(
          { error: "No se pudo actualizar el usuario: " + userError.message },
          { status: 400 },
        );
      }
    } else {
      tempPassword = generateTempPassword();

      const { data, error: createError } =
        await supabaseAdmin.auth.admin.createUser({
          email: normalizedEmail,
          password: tempPassword,
          email_confirm: true,
          user_metadata: { name: normalizedName, role },
        });

      if (createError) {
        return NextResponse.json(
          { error: "No se pudo crear el usuario: " + createError.message },
          { status: 400 },
        );
      }

      finalUserId = data.user.id;
      userCreated = true;
      try {
        await sendAdvisorWelcomeEmail({
          to: normalizedEmail,
          name: normalizedName,
          tempPassword,
        });
      } catch (emailError) {
        console.error("No se pudo enviar el correo al asesor:", emailError);
      }
    }

    const { error: advisorError } = await supabaseAdmin
      .from("advisors")
      .update({
        name: normalizedName,
        email: normalizedEmail,
        role,
        user_id: finalUserId,
        active: true,
      })
      .eq("id", id);

    if (advisorError) {
      return NextResponse.json(
        { error: advisorError.message },
        { status: 400 },
      );
    }

    await syncContpaqiEntity("advisor", id);

    return NextResponse.json({
      message: userCreated
        ? "Asesor actualizado y usuario creado correctamente."
        : "Asesor actualizado correctamente.",
      userCreated,
      tempPassword,
      email: normalizedEmail,
      user_id: finalUserId,
    });
  } catch {
    return NextResponse.json(
      { error: "Error inesperado al actualizar asesor." },
      { status: 500 },
    );
  }
}
