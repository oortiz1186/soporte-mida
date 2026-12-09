import { randomBytes } from "node:crypto";
import { requireFollowupAdmin } from "@/app/lib/followups/authorization";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    if (!await requireFollowupAdmin(request)) return NextResponse.json({error:'No autorizado'},{status:403});
    const body = await request.json();

    const { name, email, role } = body;

    if (!name || !email || !['admin','soporte'].includes(role)) {
      return NextResponse.json(
        { error: "Nombre, correo y rol son obligatorios." },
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

    const tempPassword = `Mida-${randomBytes(18).toString("base64url")}!2026`;

    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
      });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const userId = authData.user.id;

    const { error: advisorError } = await supabaseAdmin
      .from("advisors")
      .insert({
        user_id: userId,
        name,
        email,
        role,
        active: true,
        whatsapp: null,
      });

    if (advisorError) {
      return NextResponse.json(
        { error: advisorError.message },
        { status: 400 },
      );
    }

    return NextResponse.json({
      message: "Asesor creado correctamente.",
      tempPassword,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Error inesperado al crear asesor." },
      { status: 500 },
    );
  }
}
