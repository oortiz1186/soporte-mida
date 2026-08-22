import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export type AuthenticatedAdvisor = {
  id: string;
  user_id: string;
  name: string | null;
  email: string | null;
  role: string | null;
  active: boolean | null;
};

function unauthorized(message = "Sesión no válida o expirada.") {
  return NextResponse.json({ error: message }, { status: 401 });
}

function forbidden(message = "No tienes permisos para realizar esta acción.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export async function requireAdvisor(request: Request): Promise<
  | { ok: true; advisor: AuthenticatedAdvisor; accessToken: string }
  | { ok: false; response: NextResponse }
> {
  const authorization = request.headers.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return { ok: false, response: unauthorized() };
  }

  const accessToken = match[1].trim();
  const { data, error } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !data.user) {
    return { ok: false, response: unauthorized() };
  }

  const { data: advisor, error: advisorError } = await supabaseAdmin
    .from("advisors")
    .select("id, user_id, name, email, role, active")
    .eq("user_id", data.user.id)
    .eq("active", true)
    .maybeSingle();

  if (advisorError || !advisor) {
    return { ok: false, response: forbidden("Tu usuario no está habilitado como asesor.") };
  }

  return {
    ok: true,
    advisor: advisor as AuthenticatedAdvisor,
    accessToken,
  };
}

export async function requireAdmin(request: Request) {
  const auth = await requireAdvisor(request);
  if (!auth.ok) return auth;

  if (auth.advisor.role !== "admin") {
    return { ok: false as const, response: forbidden() };
  }

  return auth;
}
