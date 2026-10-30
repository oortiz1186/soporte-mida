import { createClient } from "@supabase/supabase-js";
import { requireAdvisor } from "@/app/lib/serverAuth";

export const followupsDb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

export async function followupAccess(request: Request) {
  return requireAdvisor(request);
}

export function isAdmin(role: string | null) {
  return role === "admin";
}

export const allowedMethods = ["phone", "whatsapp", "email", "other"] as const;
export const allowedResults = [
  "working_ok", "opportunity", "new_issue", "no_answer", "not_interested", "other",
] as const;
