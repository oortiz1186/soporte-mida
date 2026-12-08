import { randomBytes } from "node:crypto";
import { requireFollowupAdmin } from "@/app/lib/followups/authorization";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    if (!await requireFollowupAdmin(request)) return NextResponse.json({error:'No autorizado'},{status:403});
    const body = await request.json();

    const { user_id, email } = body;

    if (!user_id || !email) {
      return NextResponse.json(
        { error: "Faltan datos del asesor." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Faltan variables de entorno de Supabase." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const tempPassword = `Mida-${randomBytes(18).toString("base64url")}!2026`;

    const { error } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
      password: tempPassword,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "Contraseña actualizada correctamente.",
      tempPassword,
      email,
    });
  } catch {
    return NextResponse.json(
      { error: "Error inesperado al resetear contraseña." },
      { status: 500 }
    );
  }
}