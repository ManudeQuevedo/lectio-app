import {createHash} from "node:crypto";
import {rejectionMessage} from "./beta-rejection.js";
import {logResendIssue} from "./resend-log.js";
import {emailShell,paragraph,callout} from "./email-layout.js";
export function buildRejectionEmail(row){
 const m=rejectionMessage(row.rejection_reason,row.rejection_note,row.language);
 if(!m)throw Error("Invalid rejection template");
 const text=[m.title,m.intro,m.detail,m.closing,m.signature].join("\n\n");
 return {
  from:"Melior <support@melior.live>",to:[row.email],subject:m.subject,text,
  html:emailShell({lang:row.language==="es"?"es":"en",subject:m.subject,preheader:m.intro,kicker:row.language==="es"?"Sobre tu solicitud":"About your request",heading:m.title,body:paragraph(m.intro)+callout(m.detail)+paragraph(m.closing),team:m.signature})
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
