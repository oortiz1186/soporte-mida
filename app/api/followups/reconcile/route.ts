import {NextResponse} from "next/server";
import {requireFollowupAdmin} from "@/app/lib/followups/authorization";
export async function POST(req:Request){
 const a=await requireFollowupAdmin(req);if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const b=await req.json().catch(()=>null);
 if(!b||typeof b.id!=="string"||!["sent","failed"].includes(b.decision)||typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>1000)return NextResponse.json({error:"Datos inválidos"},{status:400});
 const {error}=await a.db.rpc("reconcile_followup_email",{p_id:b.id,p_actor:a.user.id,p_decision:b.decision,p_reason:b.reason});
 return error?NextResponse.json({error:"No se pudo conciliar"},{status:409}):NextResponse.json({ok:true});
}
