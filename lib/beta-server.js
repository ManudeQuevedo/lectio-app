import {readBoundedBody,trustedRequestIp} from "./api-security.js";
import {createClient} from "@supabase/supabase-js";
import {createHash,createHmac,randomBytes} from "node:crypto";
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
 const li=c.steps.map((x,n)=>`<tr><td valign="top" width="28" style="padding:0 0 10px;font:700 14px/1.6 Arial,sans-serif;color:#235e53">${n+1}.</td><td style="padding:0 0 10px;font:15px/1.6 Arial,sans-serif;color:#29433f">${x}</td></tr>`).join("");
 const html=`<!doctype html><html lang="${es?"es":"en"}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${c.subject}</title></head>
<body style="margin:0;padding:0;background:#eaf4ee;color:#29433f;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${c.pre}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#eaf4ee" style="background-image:linear-gradient(145deg,#caf0dc,#c4e5ef 55%,#f4d9a8 85%,#edb9ae);padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fffdf8" style="max-width:560px;border:1px solid #d0e1d8;border-radius:24px;overflow:hidden;background:#fffdf8">
<tr><td bgcolor="#79baa9" height="7" style="background-image:linear-gradient(90deg,#73bd9c,#91c3da,#e9c184,#e5ada1);font-size:0;line-height:7px">&nbsp;</td></tr>
<tr><td style="padding:28px 24px 32px">
<p style="font:700 42px/1 Georgia,serif;letter-spacing:-2px;margin:0;color:#183e3a">melior<span style="color:#357f6d">.</span></p>
<p style="font:12px/1.5 monospace;color:#47645d;margin:8px 0 30px">${c.tag}</p>
<div role="main">
<p style="font:12px/1.5 monospace;color:#47645d;margin:0 0 12px">${c.kicker}</p>
<h1 style="margin:0 0 18px;font:400 34px/1.16 Georgia,serif;color:#183e3a">${c.title}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.7;color:#29433f">${c.intro}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" bgcolor="#235e53" style="border-radius:12px"><a href="${link}" style="display:block;padding:16px 12px;color:#ffffff;font-size:16px;font-weight:bold;line-height:1.4;text-decoration:none">${c.button} &rarr;</a></td></tr></table>
<p style="font:12px/1.5 monospace;color:#47645d;margin:30px 0 12px">${c.next}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${li}</table>
<p style="margin:14px 0 4px;font-size:13px;line-height:1.6;color:#47645d">${c.fallback}</p>
<p style="margin:0 0 22px;font-size:12px;line-height:1.6;color:#47645d;word-break:break-all"><a href="${link}" style="color:#235e53">${link}</a></p>
<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#29433f">${c.fine}</p>
<p style="font:italic 21px/1.4 Georgia,serif;color:#235e53;margin:28px 0 5px">${c.motto}</p>
<p style="font-size:15px;color:#29433f;margin:12px 0 0">${c.team}</p>
</div>
<hr style="border:0;border-top:1px solid #d0e1d8;margin:28px 0 16px">
<p style="font-size:13px;line-height:1.6;color:#47645d;margin:0">${c.help} <a href="mailto:support@melior.live" style="color:#235e53;text-decoration:underline">support@melior.live</a></p>
</td></tr></table>
<p style="font-size:12px;line-height:1.6;color:#29433f;margin:18px 0 0">Melior &middot; Developed by Noctra Studio</p>
</td></tr></table></body></html>`;
 return {subject:c.subject,html,text};
}
