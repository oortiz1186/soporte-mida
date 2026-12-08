import { NextResponse } from "next/server";
import { requireFollowupAdmin } from "@/app/lib/followups/authorization";
export async function GET(request:Request) {
 const auth=await requireFollowupAdmin(request);
 if(!auth) return NextResponse.json({error:"No autorizado"},{status:403});
 const {data,error}=await auth.db.from("followup_settings").select("*").eq("id",true).single();
 return error?NextResponse.json({error:"Configuración no disponible"},{status:500}):NextResponse.json(data);
}
export async function PATCH(request:Request) {
 const auth=await requireFollowupAdmin(request);
 if(!auth) return NextResponse.json({error:"No autorizado"},{status:403});
 const b=await request.json().catch(()=>null);
 if(!b || typeof b.include_historical!=="boolean" || !Number.isInteger(b.interval_months) || b.interval_months<1 || b.interval_months>36 || !Number.isInteger(b.daily_advisor_limit) || b.daily_advisor_limit<1 || b.daily_advisor_limit>100 || !Number.isInteger(b.reminder_days) || b.reminder_days<1 || b.reminder_days>90 || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(b.send_time) || !["company","company_product","ticket"].includes(b.grouping_mode)) return NextResponse.json({error:"Configuración inválida"},{status:400});
 const {data,error}=await auth.db.from("followup_settings").update({enabled:b.enabled===true && process.env.FOLLOWUP_SEND_ENABLED==="true",include_historical:b.include_historical,interval_months:b.interval_months,daily_advisor_limit:b.daily_advisor_limit,reminder_days:b.reminder_days,send_time:b.send_time,grouping_mode:b.grouping_mode,updated_at:new Date().toISOString()}).eq("id",true).select().single();
 return error?NextResponse.json({error:"No se pudo guardar"},{status:500}):NextResponse.json(data);
}
