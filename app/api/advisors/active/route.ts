import {NextResponse} from "next/server";
import {requireFollowupAdmin} from "@/app/lib/followups/authorization";
export async function POST(req:Request){
 const a=await requireFollowupAdmin(req);if(!a)return NextResponse.json({error:"No autorizado"},{status:403});
 const b=await req.json().catch(()=>null);
 if(!b||typeof b.id!=="string"||typeof b.active!=="boolean"||b.id===a.advisor.id)return NextResponse.json({error:"Operación inválida"}, {status:400});
 const {error}=await a.db.from("advisors").update({active:b.active}).eq("id",b.id);
 return error?NextResponse.json({error:"No se pudo actualizar"},{status:500}):NextResponse.json({ok:true});
}
