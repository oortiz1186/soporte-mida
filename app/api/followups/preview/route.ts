import { NextResponse } from "next/server";
import { requireFollowupAdmin } from "@/app/lib/followups/authorization";
import { renderFollowupEmail,sampleFollowup } from "@/app/lib/followups/email-template";
export async function GET(request:Request) {
 const auth=await requireFollowupAdmin(request);
 if(!auth) return NextResponse.json({error:"No autorizado"},{status:403});
 const {data,error}=await auth.db.from("followup_email_templates").select("subject,body").eq("template_key","initial").single();
 if(error || !data) return NextResponse.json({error:"Plantilla no disponible"},{status:500});
 return NextResponse.json(renderFollowupEmail(sampleFollowup,data.subject,data.body));
}
