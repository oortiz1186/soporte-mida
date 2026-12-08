import {NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import {followupServer} from "@/app/lib/followups/authorization";
import {sendFollowupTest} from "@/app/lib/followups/email-service";
import {renderFollowupEmail} from "@/app/lib/followups/email-template";
export const runtime="nodejs";
export async function POST(req:Request){
 const secret=process.env.FOLLOWUP_WORKER_SECRET||"";
 const supplied=req.headers.get("authorization")||"";
 const expected="Bearer "+secret;
 if(secret.length<32||Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return NextResponse.json({error:"No autorizado"},{status:403});
 const db=followupServer();
 const {error:g}=await db.rpc("generate_support_followups");
 if(g)return NextResponse.json({error:"Error de generación"},{status:500});
 if(process.env.FOLLOWUP_SEND_ENABLED!=="true")return NextResponse.json({sent:0,disabled:true});
 const {data:job,error}=await db.rpc("claim_followup_email");
 if(error)return NextResponse.json({error:"Error de reserva"},{status:500});
 if(!job)return NextResponse.json({sent:0});
 let sent=false,subject="Seguimiento MIDA";
 try{
 const {data:t,error:e}=await db.from("followup_email_templates").select("subject,body").eq("template_key",job.kind).single();
 if(e||!t)throw Error("Plantilla no disponible");
 const tickets=job.tickets as {ticket:string;company:string;product:string;closedOn:string}[];
 const mail=renderFollowupEmail({advisor:job.advisor,company:tickets[0]?.company||"Cliente MIDA",ticket:tickets.map(x=>x.ticket).join(", "),product:[...new Set(tickets.map(x=>x.product||"Sin sistema"))].join(", "),closedOn:tickets.map(x=>new Date(x.closedOn).toLocaleDateString("es-MX",{timeZone:"America/Mexico_City"})).join(", "),dueOn:job.dueOn},t.subject,t.body);
 subject=mail.subject;
 if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(job.email))throw Error("Correo inválido");
 await sendFollowupTest(job.email,mail);sent=true;
 }catch{}
 const {error:f}=await db.rpc("finish_followup_email",{p_log:job.logId,p_sent:sent,p_subject:subject});
 return NextResponse.json({sent:sent?1:0,logged:!f,unknown:!sent},{status:f||!sent?502:200});
}
