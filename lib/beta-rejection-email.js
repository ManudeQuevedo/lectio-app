import {createHash} from "node:crypto";
import {rejectionMessage} from "./beta-rejection.js";
import {logResendIssue} from "./resend-log.js";
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function buildRejectionEmail(row){
 const m=rejectionMessage(row.rejection_reason,row.rejection_note,row.language);
 if(!m)throw Error("Invalid rejection template");
 const text=[m.title,m.intro,m.detail,m.closing,m.signature].join("\n\n");
 return {
  from:"Melior <support@melior.live>",to:[row.email],subject:m.subject,text,
  html:`<!doctype html><html lang="${row.language==="es"?"es":"en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#e2f3e9;color:#193c40;font-family:Arial,sans-serif"><main style="max-width:540px;margin:32px auto;background:#fffdf7;border-radius:22px;padding:36px"><p style="font-size:26px;color:#13776c;font-family:Georgia,serif">melior.</p><h1 style="font-family:Georgia,serif;font-size:32px;font-weight:normal">${escape(m.title)}</h1><p>${escape(m.intro)}</p><p style="padding:16px;border-radius:10px;background:#e2f3e9">${escape(m.detail)}</p><p>${escape(m.closing)}</p><p>${escape(m.signature).replace(/\n/g,"<br>")}</p><p style="font-size:13px">Melior · The Art of Becoming<br>support@melior.live</p></main></body></html>`
 };
}
export async function sendRejectionEmail(row,mail,{apiKey,send=fetch,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 if(!apiKey){logResendIssue("Rejection email skipped: missing RESEND_API_KEY",{missingKey:true});return null}
 const key=createHash("sha256").update(row.email+"\n"+row.rejected_at).digest("hex");
 const headers={Authorization:"Bearer "+apiKey,"Content-Type":"application/json","Idempotency-Key":"melior-beta-rejection-"+key};
 const body=JSON.stringify(mail);
 for(let attempt=0;attempt<2;attempt++){
  try{
   const res=await send("https://api.resend.com/emails",{method:"POST",headers,body,signal:AbortSignal.timeout(5000)});
   if(res.ok){const result=await res.json();return typeof result.id==="string"&&result.id?result.id:null}
   logResendIssue("Rejection email Resend error",{status:res.status});
   if(res.status!==429&&res.status<500)return null;
  }catch{logResendIssue("Rejection email network error",{reason:"network"})}
  if(attempt===0)await pause(1000);
 }
 return null;
}
