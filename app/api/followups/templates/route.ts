import {NextResponse} from "next/server";
import {requireFollowupAdmin} from "@/app/lib/followups/authorization";
export async function GET(req:Request){
 const a=await requireFollowupAdmin(req); if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const {data,error}=await a.db.from("followup_email_templates").select("template_key,subject,body").order("template_key");
 return error?NextResponse.json({error:"No disponible"},{status:500}):NextResponse.json(data);
}
export async function PATCH(req:Request){
 const a=await requireFollowupAdmin(req); if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const b=await req.json().catch(()=>null);
 if(!b||!["initial","reminder"].includes(b.template_key)||typeof b.subject!=="string"||!b.subject.trim()||b.subject.length>200||/[\r\n]/.test(b.subject)||typeof b.body!=="string"||!b.body.trim()||b.body.length>5000)return NextResponse.json({error:"Plantilla inválida"},{status:400});
 const {error}=await a.db.from("followup_email_templates").update({subject:b.subject,body:b.body,updated_at:new Date().toISOString()}).eq("template_key",b.template_key);
 return error?NextResponse.json({error:"No se pudo guardar"},{status:500}):NextResponse.json({ok:true});
}
