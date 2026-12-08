import {NextResponse} from "next/server";
import {requireFollowupAdmin} from "@/app/lib/followups/authorization";
export async function GET(req:Request){
 const a=await requireFollowupAdmin(req); if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const {data,error}=await a.db.from("followup_email_logs").select("id,recipient,subject,kind,status,created_at,sent_at,error_message").order("created_at",{ascending:false}).limit(100);
 return error?NextResponse.json({error:"Bitácora no disponible"},{status:500}):NextResponse.json(data);
}
