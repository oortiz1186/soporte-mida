import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { id, user_id, name, email, role } = body;

    if (!id || !name || !email || !role) {
      return NextResponse.json(
        { error: "Faltan datos del asesor." },
        { status: 400 },
      );
    }

    const { error: advisorError } = await supabaseAdmin
      .from("advisors")
      .update({
        name,
        email,
        role,
      })
      .eq("id", id);

    if (advisorError) {
      return NextResponse.json(
        { error: advisorError.message },
        { status: 400 },
      );
    }

    if (user_id) {
      const { error: userError } =
        await supabaseAdmin.auth.admin.updateUserById(user_id, {
          email,
          user_metadata: {
            name,
            role,
          },
        });

      if (userError) {
        return NextResponse.json(
          {
            error:
              "El asesor se actualizó, pero no se pudo actualizar el usuario de Supabase Auth: " +
              userError.message,
          },
          { status: 400 },
        );
      }
    }

    return NextResponse.json({
      message: "Asesor actualizado correctamente.",
    });
  } catch {
    return NextResponse.json(
      { error: "Error inesperado al actualizar asesor." },
      { status: 500 },
    );
  }
}