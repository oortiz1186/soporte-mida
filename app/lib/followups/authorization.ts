import { createClient } from "@supabase/supabase-js";
export function followupServer() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {auth:{persistSession:false,autoRefreshToken:false}});
}
export async function requireFollowupAdmin(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return null;
  const db = followupServer();
  const {data:{user},error} = await db.auth.getUser(token);
  if (error || !user) return null;
  // Independent trusted allowlist until existing advisor write policies are hardened.
  const allowed = (process.env.FOLLOWUP_ADMIN_USER_IDS || "").split(",").map(x=>x.trim());
  if (!allowed.includes(user.id)) return null;
  const {data:advisor,error:roleError} = await db.from("advisors").select("id").eq("user_id",user.id).eq("role","admin").eq("active",true).single();
  if (roleError || !advisor) return null;
  return {db,user,advisor};
}
