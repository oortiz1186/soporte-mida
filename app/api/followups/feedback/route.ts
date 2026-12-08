import {NextResponse} from "next/server";
import {followupServer} from "@/app/lib/followups/authorization";
export async function POST(req:Request){
 const token=req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
 if(!token)return NextResponse.json({error:"No autorizado"},{status:403});
 const db=followupServer();const {data:{user},error}=await db.auth.getUser(token);
 if(error||!user)return NextResponse.json({error:"No autorizado"},{status:403});
 const b=await req.json().catch(()=>null);
 if(!b||typeof b.id!=="string"||!/^[0-9a-f-]{36}$/i.test(b.id)||typeof b.notes!=="string"||!b.notes.trim()||b.notes.length>5000||!["phone","whatsapp","email","other"].includes(b.channel)||!["satisfied","needs_support","quote","no_answer","not_interested","contact_again"].includes(b.outcome)|| (b.next!=null&&(typeof b.next!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(b.next))))return NextResponse.json({error:"Datos inválidos"},{status:400});
 const {error:e}=await db.rpc("record_followup_feedback",{p_user:user.id,p_followup:b.id,p_channel:b.channel,p_outcome:b.outcome,p_notes:b.notes.trim(),p_next:b.next||null});
 return e?NextResponse.json({error:"No se pudo registrar. Verifica el estado y la fecha de contacto."},{status:409}):NextResponse.json({ok:true});
}
