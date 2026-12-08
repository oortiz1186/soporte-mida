import { decryptText } from "@/app/lib/crypto";
import { requireFollowupAdmin } from "@/app/lib/followups/authorization";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(request: Request) {
  try {
    const admin=await requireFollowupAdmin(request);
    if (!admin) return NextResponse.json({error:'No autorizado'},{status:403});
    const body = await request.json();

    const {
      to,
      emailFrom,
      emailFromName,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPassword,
      settingId,
      smtpSecure,
    } = body;

    if (!to || !emailFrom || !smtpHost || !smtpPort || !smtpUser) {
      return NextResponse.json(
        { error: "Faltan datos SMTP para enviar la prueba." },
        { status: 400 },
      );
    }

    const {data:stored,error:readError}=await admin.db.from("system_settings").select("smtp_password,smtp_host,smtp_user,smtp_port,smtp_secure").eq("id",settingId).single();
    if(readError||!stored)return NextResponse.json({error:"Configuración no disponible"},{status:400});
    if(smtpPassword==="********"&&(smtpHost!==stored.smtp_host||smtpUser!==stored.smtp_user||Number(smtpPort)!==stored.smtp_port||Boolean(smtpSecure)!==stored.smtp_secure))return NextResponse.json({error:"Introduce la contraseña al cambiar el servidor SMTP"},{status:400});
    const finalPassword=smtpPassword==="********"?decryptText(stored.smtp_password||""):smtpPassword;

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