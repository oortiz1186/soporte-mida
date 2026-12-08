import {NextResponse} from "next/server";
import {requireFollowupAdmin} from "@/app/lib/followups/authorization";
export async function GET(req:Request){
 const a=await requireFollowupAdmin(req);if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const {data:s,error:se}=await a.db.from("followup_settings").select("interval_months,include_historical,timezone").eq("id",true).single();
 if(se||!s)return NextResponse.json({error:"Configuración no disponible"},{status:500});
 const {data:advisors,error:ae}=await a.db.from("advisors").select("user_id,name,active,email");
 if(ae)return NextResponse.json({error:"Asesores no disponibles"},{status:500});
 const months:Record<string,number>={};const counts:Record<string,number>={};
 let total=0,missingDate=0,missingAdvisor=0,missingCompany=0;
 for(let offset=0;;offset+=500){
 const {data,error}=await a.db.from("tickets").select("id,closed_at,user_id,company_id").eq("status_id",3).order("id").range(offset,offset+499);
 if(error)return NextResponse.json({error:"No se pudo consultar históricos"},{status:500});
 for(const t of data||[]){
 total++;if(!t.company_id)missingCompany++;
 if(!t.closed_at){missingDate++;continue}
 const matches=(advisors||[]).filter(x=>x.user_id===t.user_id&&x.active&&x.email?.trim());
 if(matches.length!==1){missingAdvisor++;continue}
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:s.timezone,year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date(t.closed_at));
 const year=Number(parts.find(p=>p.type==="year")?.value),month=Number(parts.find(p=>p.type==="month")?.value);
 const d=new Date(Date.UTC(year,month-1+s.interval_months,1));
 const key=d.toISOString().slice(0,7);
 months[key]=(months[key]||0)+1;
 const name=matches[0].name;counts[name]=(counts[name]||0)+1;
 }
 if(!data||data.length<500)break;
 }
 return NextResponse.json({total,missingDate,missingAdvisor,missingCompany,months,counts,includeHistorical:s.include_historical,mode:"ticket_count_only"});
}
