"use client";
import ReassignFollowups from "./ReassignFollowups";
import {useEffect,useState} from "react";
import {supabase} from "@/app/lib/supabase";
type Settings={enabled:boolean;interval_months:number;include_historical:boolean;send_time:string;daily_advisor_limit:number;reminder_days:number;grouping_mode:string};
type Template={template_key:string;subject:string;body:string};
type Log={id:string;recipient:string;subject:string;status:string;created_at:string;error_message:string|null};
async function api<T>(path:string,method="GET",body?:unknown):Promise<T>{
 const {data:{session}}=await supabase.auth.getSession();
 if(!session)throw new Error("Sesión no disponible");
 const r=await fetch("/api/followups/"+path,{method,headers:{Authorization:"Bearer "+session.access_token,"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
 const d=await r.json(); if(!r.ok)throw new Error(d.error||"Error de solicitud"); return d as T;
}
// Temporarily hide manual administrative tools; retain implementation for later use.
const SHOW_ADVANCED_FOLLOWUPS=false;
const field="border rounded-lg p-2 w-full text-slate-800";
const button="bg-[#0F41A6] text-white rounded-lg px-4 py-2 disabled:opacity-50";
export default function FollowupSettings(){
 const [s,setS]=useState<Settings|null>(null);
 const [templates,setTemplates]=useState<Template[]>([]);
 const [preview,setPreview]=useState<{subject:string;html:string}|null>(null);
 const [logs,setLogs]=useState<Log[]>([]);
 const [to,setTo]=useState("");
 const [reconcile,setReconcile]=useState<{id:string;decision:string;reason:string}|null>(null);
 const [report,setReport]=useState<{statuses:Record<string,number>;outcomes:Record<string,number>;advisors:{id:string;name:string;total:number;completed:number;overdue:number}[]}|null>(null);
 const [simulation,setSimulation]=useState<{total:number;missingDate:number;missingAdvisor:number;missingCompany:number;months:Record<string,number>;counts:Record<string,number>;includeHistorical:boolean}|null>(null);
 const [tab,setTab]=useState("settings");
 const labels:Record<string,string>={scheduled:"Programados",pending:"Pendientes",rescheduled:"Reprogramados",completed:"Completados",cancelled:"Cancelados",satisfied:"Satisfecho",needs_support:"Requiere soporte",quote:"Cotización",no_answer:"No contesta",not_interested:"No interesado",contact_again:"Contactar después"};
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function run(fn:()=>Promise<void>){setBusy(true);setMessage("");try{await fn()}catch(e){setMessage(e instanceof Error?e.message:"Error")}finally{setBusy(false)}}
 async function load(){const [settings,t,l]=await Promise.all([api<Settings>("settings"),api<Template[]>("templates"),api<Log[]>("logs")]);setS({...settings,send_time:settings.send_time.slice(0,5)});setTemplates(t);setLogs(l)}
 useEffect(()=>{void run(load)},[]);
 return <section className="space-y-5 text-slate-800">
 <h2 className="text-2xl font-bold text-[#0F41A6]">Seguimiento de clientes</h2>
 <p className="bg-amber-50 border border-amber-200 rounded-lg p-3">La activación requiere autorización del servidor. Las pruebas usan datos ficticios.</p>
 {message&&<p role="status" className="border rounded-lg p-3">{message}</p>}
 <nav className="flex flex-wrap gap-2">{Object.entries({settings:"Configuración",email:"Plantillas y pruebas",logs:"Historial de envíos"}).map(([k,v])=><button key={k} className={tab===k?button:"border rounded-lg px-4 py-2 bg-white"} disabled={busy} onClick={()=>{setTab(k);if(k==="logs")void run(async()=>setLogs(await api("logs")))}}>{v}</button>)}</nav>
 <div hidden={tab!=="settings"} className="space-y-4">{s&&<form className="bg-white border rounded-xl p-5 space-y-4" onSubmit={e=>{e.preventDefault();void run(async()=>{const saved=await api<Settings>("settings","PATCH",s);setS({...saved,send_time:saved.send_time.slice(0,5)});setMessage(s.enabled&&!saved.enabled?"Activación bloqueada por el servidor":"Configuración guardada")})}}>
 <h3 className="font-bold">Configuración</h3>
 <div className="grid sm:grid-cols-2 gap-4">
 {([["interval_months","Meses después del cierre",1,36],["daily_advisor_limit","Máximo diario por asesor",1,100],["reminder_days","Días para recordatorio",1,90]] as const).map(([key,label,min,max])=><label key={key}>{label}<input className={field} type="number" min={min} max={max} required value={s[key]} onChange={e=>setS({...s,[key]:Number(e.target.value)})}/></label>)}
 <label>Hora de envío<input className={field} type="time" required value={s.send_time} onChange={e=>setS({...s,send_time:e.target.value})}/></label>
 <label>Agrupación<select className={field} value={s.grouping_mode} onChange={e=>setS({...s,grouping_mode:e.target.value})}><option value="company">Empresa y asesor</option><option value="company_product">Empresa, producto y asesor</option><option value="ticket">Ticket</option></select></label>
 <label><input type="checkbox" checked={s.enabled} onChange={e=>{if(!e.target.checked||window.confirm("¿Solicitar activación de correos automáticos?"))setS({...s,enabled:e.target.checked})}}/> Habilitar correos automáticos</label><label><input type="checkbox" checked={s.include_historical} onChange={e=>setS({...s,include_historical:e.target.checked})}/> Incluir históricos</label>
 </div><button className={button} disabled={busy}>Guardar configuración</button></form>}{SHOW_ADVANCED_FOLLOWUPS&&<details className="bg-white border rounded-xl p-5 space-y-4"><summary className="cursor-pointer font-semibold">Opciones avanzadas de seguimiento</summary>
 <div className="bg-white border rounded-xl p-5 space-y-3"><h3 className="font-bold">Simulación histórica</h3><p>Consulta de tickets cerrados con la configuración guardada; no crea registros ni envía correos. Conteo por ticket, antes de agrupar.</p><button className={button} disabled={busy} onClick={()=>run(async()=>setSimulation(await api("historical")))}>Simular históricos</button>{simulation&&<div className="space-y-2"><p>Total: {simulation.total} · Sin fecha: {simulation.missingDate} · Asesor no válido: {simulation.missingAdvisor} · Sin empresa vinculada: {simulation.missingCompany}</p><p>Históricos habilitados: {simulation.includeHistorical?"Sí":"No"}</p>{Object.entries(simulation.months).sort().map(([m,n])=><p key={m}>{m}: {n} servicios</p>)}{Object.entries(simulation.counts).map(([a,n])=><p key={a}>{a}: {n} servicios</p>)}</div>}</div>
 <div className="bg-white border rounded-xl p-5 space-y-3"><h3 className="font-bold">Generación y reportes</h3><p>Genera registros programados sin enviar correos.</p><div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={()=>{if(window.confirm("¿Generar seguimientos con la configuración guardada?"))void run(async()=>{const r=await api<{ticketsLinked:number}>("generate","POST");setMessage("Servicios vinculados: "+r.ticketsLinked);setReport(await api("reports"))})}}>Generar seguimientos</button><button className={button} disabled={busy} onClick={()=>run(async()=>setReport(await api("reports")))}>Consultar reportes</button></div>{report&&<><h4 className="font-bold">Estados</h4>{Object.entries(report.statuses).map(([k,v])=><div key={k} className="inline-block border rounded-lg p-3 mr-2"><p>{labels[k]||k}</p><strong className="text-xl">{v}</strong></div>)}<h4 className="font-bold">Resultados de contacto</h4>{Object.entries(report.outcomes).map(([k,v])=><p key={k}>{labels[k]||k}: {v}</p>)}<div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{["Asesor","Total","Completados","Vencidos","Cumplimiento"].map(x=><th key={x} className="text-left p-2">{x}</th>)}</tr></thead><tbody>{report.advisors.map(a=><tr key={a.id} className="border-t"><td className="p-2">{a.name}</td><td>{a.total}</td><td>{a.completed}</td><td>{a.overdue}</td><td>{a.total?Math.round(a.completed/a.total*100)+"%":"—"}</td></tr>)}</tbody></table></div></>}</div>
 <details className="border rounded-lg p-3"><summary className="cursor-pointer font-semibold">Reasignación administrativa</summary><ReassignFollowups /></details></details>}</div><div hidden={tab!=="email"} className="space-y-4">{templates.map((t,i)=><form key={t.template_key} className="bg-white border rounded-xl p-5 space-y-3" onSubmit={e=>{e.preventDefault();void run(async()=>{await api("templates","PATCH",t);setPreview(null);setMessage("Plantilla guardada")})}}>
 <h3 className="font-bold">Plantilla: {t.template_key==="initial"?"Inicial":"Recordatorio"}</h3>
 <label>Asunto<input className={field} required maxLength={200} value={t.subject} onChange={e=>setTemplates(old=>old.map((x,j)=>j===i?{...x,subject:e.target.value}:x))}/></label>
 <label>Mensaje<textarea className={field} rows={5} required maxLength={5000} value={t.body} onChange={e=>setTemplates(old=>old.map((x,j)=>j===i?{...x,body:e.target.value}:x))}/></label>
 <p className="text-sm">Variables: {"{{advisor}}, {{company}}, {{ticket}}, {{product}}, {{closedOn}}, {{dueOn}}"}</p>
 <button className={button} disabled={busy}>Guardar plantilla</button></form>)}
 <div className="bg-white border rounded-xl p-5 space-y-3"><h3 className="font-bold">Vista previa y prueba de correo</h3>
 <button className={button} disabled={busy} onClick={()=>run(async()=>setPreview(await api("preview")))}>Previsualizar plantilla inicial guardada</button>
 {preview&&<><p>{preview.subject}</p><iframe title="Vista previa de correo" sandbox="" srcDoc={preview.html} className="w-full h-96 border rounded"/></>}
 <form className="space-y-2" onSubmit={e=>{e.preventDefault();if(window.confirm("¿Enviar un correo de prueba a "+to+"?"))void run(async()=>{const r=await api<{logged:boolean}>("test-email","POST",{to});setMessage(r.logged?"SMTP aceptó el correo de prueba":"SMTP aceptó el correo; revisar bitácora");setLogs(await api("logs"))})}}>
 <label>Destinatario de prueba<input className={field} type="email" required value={to} onChange={e=>setTo(e.target.value)}/></label><button className={button} disabled={busy}>Enviar prueba</button></form></div></div><div hidden={tab!=="logs"} className="space-y-4">
 <div className="bg-white border rounded-xl p-5 overflow-x-auto"><div className="flex flex-wrap items-center justify-between gap-2 mb-3"><h3 className="font-bold">Bitácora (últimos 100 envíos)</h3><button className={button} disabled={busy} onClick={()=>run(async()=>setLogs(await api("logs")))}>Actualizar historial</button></div><table className="w-full text-sm"><thead><tr>{["Fecha","Destinatario","Asunto","Estado","Detalle"].map(x=><th key={x} className="text-left p-2">{x}</th>)}</tr></thead><tbody>{logs.map(l=><tr key={l.id} className="border-t"><td className="p-2">{new Date(l.created_at).toLocaleString("es-MX")}</td><td>{l.recipient}</td><td>{l.subject}</td><td>{({sent:"Enviado",failed:"Fallido",queued:"En cola",sending:"En proceso",unknown:"Por conciliar"} as Record<string,string>)[l.status]||l.status}</td><td>{l.error_message}{(l.status==="unknown"||l.status==="sending")&&<button className="underline text-blue-700 ml-2" onClick={()=>setReconcile({id:l.id,decision:"sent",reason:""})}>Conciliar</button>}</td></tr>)}</tbody></table>{!logs.length&&<p>Sin envíos registrados.</p>}</div>
 {reconcile&&<form className="bg-white border rounded-xl p-5 space-y-3" onSubmit={e=>{e.preventDefault();if(window.confirm("¿Confirmas haber verificado el resultado SMTP?"))void run(async()=>{await api("reconcile","POST",reconcile);setReconcile(null);setLogs(await api("logs"));setMessage("Envío conciliado")})}}><h3 className="font-bold">Conciliar envío</h3><p>Verifica primero los registros del proveedor SMTP. No se reenviará automáticamente.</p><select className={field} value={reconcile.decision} onChange={e=>setReconcile({...reconcile,decision:e.target.value})}><option value="sent">Enviado confirmado</option><option value="failed">Fallo confirmado</option></select><textarea className={field} required maxLength={1000} placeholder="Evidencia y motivo" value={reconcile.reason} onChange={e=>setReconcile({...reconcile,reason:e.target.value})}/><button className={button} disabled={busy||!reconcile.reason.trim()}>Confirmar</button><button type="button" onClick={()=>setReconcile(null)}>Cancelar</button></form>}
 </div>
 </section>
}
