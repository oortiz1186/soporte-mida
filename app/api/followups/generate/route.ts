import {NextResponse} from "next/server";
import {requireFollowupAdmin} from "@/app/lib/followups/authorization";
export async function POST(req:Request){
 const a=await requireFollowupAdmin(req);if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const {data,error}=await a.db.rpc("generate_support_followups");
 return error?NextResponse.json({error:"No se pudieron generar seguimientos"},{status:500}):NextResponse.json({ticketsLinked:data});
}
