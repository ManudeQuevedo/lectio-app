import {readBoundedBody,trustedRequestIp} from "./api-security.js";
import {createClient} from "@supabase/supabase-js";
import {createHash,createHmac,randomBytes} from "node:crypto";
import {emailShell,paragraph,small,button,esc} from "./email-layout.js";
export const hashToken=token=>createHash("sha256").update(token).digest("hex");
export const newToken=()=>randomBytes(32).toString("base64url");
export const validEmail=e=>typeof e==="string"&&e.length<=254&&/^[^\s@<>"]{1,64}@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i.test(e)&&!e.includes("..");
export const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private","Referrer-Policy":"no-referrer"}});
export function adminClient(){const url=process.env.NEXT_SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"",key=process.env.SUPABASE_SECRET_KEY||"";const u=new URL(url);if(u.protocol!=="https:"||!u.hostname.endsWith(".supabase.co")||u.pathname!=="/"||u.username||u.password||!key.startsWith("sb_secret_"))throw Error("Unavailable");return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})}
export async function bodyOf(req){if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length")||0)>4096)throw Error("Invalid request");const body=(await readBoundedBody(req,4096)).toString("utf8");return JSON.parse(body)}
export function origin(){const x=new URL(process.env.MELIOR_BETA_ORIGIN||"https://melior.live");if(x.protocol!=="https:"||x.pathname!=="/"||x.username||x.password)throw Error("Unavailable");return x.origin}
export function ipHash(req){const header=trustedRequestIp(req);if(!header)throw Error("Unavailable");return createHmac("sha256",process.env.SUPABASE_SECRET_KEY).update(header.split(",")[0].trim()).digest("hex")}
export async function human(req,token){if(typeof token!=="string"||!token||token.length>2048||!process.env.MELIOR_TURNSTILE_SECRET_KEY)return false;const res=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret:process.env.MELIOR_TURNSTILE_SECRET_KEY,response:token}),signal:AbortSignal.timeout(6000)});const v=await res.json();return v.success===true&&v.action==="beta_request"&&v.hostname===new URL(req.url).hostname}
export function confirmationEmail(token,language){
 const es=language==="es",link=origin()+"/beta#verify="+token;
 const c=es?{
  subject:"Melior · Confirma tu correo",pre:"Un paso pequeño: confirma tu correo y revisamos tu solicitud.",tag:"El arte de convertirte.",kicker:"Tu primer paso",title:"Un espacio para ti.",
  intro:"Gracias por querer dar este pequeño paso. Confirma tu correo y el equipo de Melior revisará tu solicitud de acceso a la beta.",
  button:"Confirmar mi correo",next:"Qué pasa después",
  steps:["Confirmas tu correo con el botón de arriba.","Revisamos tu solicitud a mano; no es automático.","Te escribimos con una invitación o con una respuesta honesta."],
  fallback:"Si el botón no funciona, copia este enlace en tu navegador:",
  fine:"El enlace vence en 24 horas. Si no lo solicitaste, ignora este mensaje: esto no crea una cuenta.",help:"¿Necesitas ayuda?",motto:"Un día a la vez.",team:"El equipo de Melior"
 }:{
  subject:"Melior · Confirm your email",pre:"One small step: confirm your email and we will review your request.",tag:"The art of becoming.",kicker:"Your first step",title:"A space of your own.",
  intro:"Thank you for taking this small step. Confirm your email and the Melior team will review your beta request.",
  button:"Confirm my email",next:"What happens next",
  steps:["You confirm your email with the button above.","We review your request by hand; it is not automatic.","We write back with an invitation or an honest answer."],
  fallback:"If the button does not work, copy this link into your browser:",
  fine:"The link expires in 24 hours. If you did not request it, ignore this email: this does not create an account.",help:"Need help?",motto:"One day at a time.",team:"The Melior team"
 };
 const text=[c.kicker.toUpperCase(),c.title,c.intro,c.button+": "+link,c.next+":",...c.steps.map((x,n)=>(n+1)+". "+x),c.fine,c.motto+"\n"+c.team,"support@melior.live"].join("\n\n");
 const li=c.steps.map((x,n)=>`<tr><td valign="top" width="28" style="padding:0 0 10px;font:700 14px/1.6 Arial,sans-serif;color:#235e53">${n+1}.</td><td style="padding:0 0 10px;font:15px/1.6 Arial,sans-serif;color:#29433f">${esc(x)}</td></tr>`).join("");
 const body=paragraph(c.intro)+button(link,c.button)
  +`<p style="font:12px/1.5 monospace;color:#47645d;margin:6px 0 12px">${esc(c.next)}</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${li}</table>`
  +`<p style="margin:14px 0 4px;font-size:13px;line-height:1.6;color:#47645d">${esc(c.fallback)}</p><p style="margin:0 0 22px;font-size:12px;line-height:1.6;color:#47645d;word-break:break-all"><a href="${link}" style="color:#235e53">${link}</a></p>`
  +small(c.fine);
 const html=emailShell({lang:es?"es":"en",subject:c.subject,preheader:c.pre,tagline:c.tag,kicker:c.kicker,heading:c.title,body,motto:c.motto,team:c.team,help:c.help});
 return {subject:c.subject,html,text};
}
