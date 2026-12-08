import {NextResponse} from "next/server";
import {requireFollowupAdmin} from "@/app/lib/followups/authorization";
export async function GET(req:Request){
 const a=await requireFollowupAdmin(req);if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const {data,error}=await a.db.rpc("followup_report");
 return error?NextResponse.json({error:"Reporte no disponible"},{status:500}):NextResponse.json(data);
}
