import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/serverAuth";

function generateTempPassword() {
  return `Mida-${crypto.randomBytes(12).toString("base64url")}!`;
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const { name, email, role } = body;

    if (!name || !email || !role || !["admin", "soporte"].includes(role)) {
      return NextResponse.json(
        { error: "Nombre, correo y rol válidos son obligatorios." },
        { status: 400 },
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Faltan variables de entorno de Supabase." },
        { status: 500 },
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const tempPassword = generateTempPassword();

    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email: String(email).trim().toLowerCase(),
        password: tempPassword,
        email_confirm: true,
      });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const userId = authData.user.id;
    const { error: advisorError } = await supabaseAdmin.from("advisors").insert({
      user_id: userId,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      role,
      active: true,
      whatsapp: null,
    });

    if (advisorError) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: advisorError.message }, { status: 400 });
    }

    return NextResponse.json({
      message: "Asesor creado correctamente.",
      tempPassword,
    });
  } catch {
    return NextResponse.json(
      { error: "Error inesperado al crear asesor." },
      { status: 500 },
    );
  }
}
