import {NextResponse} from "next/server";
import {followupServer} from "@/app/lib/followups/authorization";
export async function GET(req:Request){
 const token=req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
 if(!token)return NextResponse.json({error:"No autorizado"},{status:403});
 const db=followupServer();
 const {data:{user},error}=await db.auth.getUser(token);
 if(error||!user)return NextResponse.json({error:"No autorizado"},{status:403});
 const {data:a,error:ae}=await db.from("advisors").select("id").eq("user_id",user.id).eq("active",true).single();
 if(ae||!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const page=Number(new URL(req.url).searchParams.get("page")||"0");
 if(!Number.isSafeInteger(page)||page<0||page>100000)return NextResponse.json({error:"Página inválida"},{status:400});
 const {data,error:e}=await db.from("followups").select("id,due_on,status,next_contact_on,completed_at,followup_tickets(ticket_id,closed_at,tickets(ticket_number,company_name,contact_person,system_contpaqi,subject)),followup_contacts(channel,outcome,notes,created_at)").eq("advisor_id",a.id).order("due_on").order("id").range(page*50,page*50+49);
 return e?NextResponse.json({error:"No se pudieron consultar seguimientos"},{status:500}):NextResponse.json(data);
}
