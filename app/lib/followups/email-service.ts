import nodemailer from "nodemailer";
import { decryptText } from "@/app/lib/crypto";
import { followupServer } from "./authorization";
export async function sendFollowupTest(to:string, mail:{subject:string;text:string;html:string}) {
 const db=followupServer();
 const {data:s,error}=await db.from("system_settings").select("smtp_host,smtp_port,smtp_secure,smtp_user,smtp_password,email_from,email_from_name").single();
 if(error || !s?.smtp_host || !s.smtp_user || !s.smtp_password || !s.email_from) throw new Error("SMTP no configurado");
 const transporter=nodemailer.createTransport({host:s.smtp_host,port:s.smtp_port||587,secure:Boolean(s.smtp_secure),requireTLS:!s.smtp_secure,auth:{user:s.smtp_user,pass:decryptText(s.smtp_password)},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000});
 const info=await transporter.sendMail({from:{name:s.email_from_name||"Soporte MIDA",address:s.email_from},to, ...mail});
 if(!info.accepted?.length) throw new Error("SMTP no aceptó el destinatario");
}
