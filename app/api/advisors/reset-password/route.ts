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
    const { user_id, email } = body;

    if (!user_id || !email) {
      return NextResponse.json(
        { error: "Faltan datos del asesor." },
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

    const { data: targetAdvisor, error: targetError } = await supabaseAdmin
      .from("advisors")
      .select("user_id, email")
      .eq("user_id", user_id)
      .maybeSingle();

    if (targetError || !targetAdvisor) {
      return NextResponse.json({ error: "Asesor no encontrado." }, { status: 404 });
    }

    const { error } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
      password: tempPassword,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      message: "Contraseña actualizada correctamente.",
      tempPassword,
      email: targetAdvisor.email || email,
    });
  } catch {
    return NextResponse.json(
      { error: "Error inesperado al resetear contraseña." },
      { status: 500 },
    );
  }
}
