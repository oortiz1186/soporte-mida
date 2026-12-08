import { NextResponse } from "next/server";
import { requireFollowupAdmin } from "@/app/lib/followups/authorization";
import { renderFollowupEmail,sampleFollowup } from "@/app/lib/followups/email-template";
import { sendFollowupTest } from "@/app/lib/followups/email-service";
export async function POST(request:Request) {
 const auth=await requireFollowupAdmin(request);
 if(!auth) return NextResponse.json({error:"No autorizado"},{status:403});
 const b=await request.json().catch(()=>null);
 const to=typeof b?.to==="string"?b.to.trim():"";
 if(to.length>254 || !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(to)) return NextResponse.json({error:"Destinatario inválido"},{status:400});
 const {data,error}=await auth.db.from("followup_email_templates").select("subject,body").eq("template_key","initial").single();
 if(error || !data) return NextResponse.json({error:"Plantilla no disponible"},{status:500});
 const mail=renderFollowupEmail(sampleFollowup,"[PRUEBA] "+data.subject,data.body);
 const {data:log,error:logError}=await auth.db.from("followup_email_logs").insert({recipient:to,subject:mail.subject,kind:"test",status:"sending",dedup_key:"test:"+crypto.randomUUID()}).select("id").single();
 if(logError || !log) return NextResponse.json({error:"No se pudo registrar la prueba"},{status:500});
 try { await sendFollowupTest(to,mail); } catch {
 await auth.db.from("followup_email_logs").update({status:"unknown",error_message:"No se pudo confirmar aceptación SMTP"}).eq("id",log.id);
 return NextResponse.json({error:"No se pudo confirmar el envío; revisar antes de repetir"},{status:502});
 }
 const {error:saveError}=await auth.db.from("followup_email_logs").update({status:"sent",sent_at:new Date().toISOString()}).eq("id",log.id);
 return NextResponse.json({ok:true,logged:!saveError});
}
