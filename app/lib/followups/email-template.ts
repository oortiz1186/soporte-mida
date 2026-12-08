export type FollowupEmail = {advisor:string;company:string;ticket:string;product:string;closedOn:string;dueOn:string};
const escapeHtml = (s:string) => s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));
export const sampleFollowup: FollowupEmail = {advisor:"Asesor MIDA",company:"Empresa de demostración",ticket:"MIDA-DEMO",product:"CONTPAQi Contabilidad",closedOn:"08/12/2026",dueOn:"08/06/2027"};
export function renderFollowupEmail(data:FollowupEmail, subject:string, body:string) {
 const interpolate = (s:string)=>s.replace(/\{\{(advisor|company|ticket|product|closedOn|dueOn)\}\}/g,(_,key:string)=>data[key as keyof FollowupEmail]);
 const message=interpolate(body);
 const rows=[["Empresa",data.company],["Folio",data.ticket],["Sistema",data.product],["Cierre",data.closedOn],["Seguimiento",data.dueOn]];
 const url="https://soporte.mida.mx";
 return {subject:interpolate(subject).replace(/[\r\n]/g," "),text:message+"\n\n"+rows.map(([k,v])=>k+": "+v).join("\n")+"\n\n"+url,html:`<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#172b4d"><div style="background:#123b70;color:white;padding:24px"><h2>MIDA | Seguimiento de clientes</h2></div><div style="padding:24px"><p style="white-space:pre-wrap">${escapeHtml(message)}</p><table style="width:100%;border-collapse:collapse">${rows.map(([k,v])=>`<tr><td style="padding:8px;border-bottom:1px solid #ddd"><strong>${escapeHtml(k)}</strong></td><td>${escapeHtml(v)}</td></tr>`).join("")}</table><p><a href="${url}" style="background:#123b70;color:white;padding:12px 18px;display:inline-block;text-decoration:none">Abrir Soporte MIDA</a></p></div></div>`};
}
