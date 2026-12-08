import {NextResponse} from "next/server";
import {requireFollowupAdmin} from "@/app/lib/followups/authorization";
export async function GET(req:Request){
 const a=await requireFollowupAdmin(req);if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const page=Number(new URL(req.url).searchParams.get("page")||0);
 if(!Number.isSafeInteger(page)||page<0||page>100000)return NextResponse.json({error:"Página inválida"},{status:400});
 const [f,ad]=await Promise.all([a.db.from("followups").select("id,advisor_id,status,due_on,followup_tickets(tickets(company_name,ticket_number))").in("status",["pending","rescheduled"]).order("due_on").order("id").range(page*50,page*50+49),a.db.from("advisors").select("id,name,email,user_id").eq("active",true).not("user_id","is",null).order("name")]);
 if(f.error||ad.error)return NextResponse.json({error:"Consulta no disponible"},{status:500});
 return NextResponse.json({items:f.data,advisors:ad.data.filter(x=>x.email?.trim()).map(x=>({id:x.id,name:x.name}))});
}
