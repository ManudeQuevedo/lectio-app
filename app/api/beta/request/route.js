import {adminClient,bodyOf,confirmationEmail,hashToken,human,ipHash,newToken,reply,validEmail} from "@/lib/beta-server";
export const runtime="nodejs";
const generic={ok:true};
export async function POST(req){try{
 const body=await bodyOf(req),email=typeof body.email==="string"?body.email.trim().toLowerCase():"",language=body.language==="es"?"es":"en";
 if(!validEmail(email)||body.website)return reply({ok:false},400);
 if(!process.env.RESEND_API_KEY||!process.env.MELIOR_TURNSTILE_SECRET_KEY)return reply({ok:false},503);
 if(!await human(req,body.token))return reply({ok:false},400);
 const admin=adminClient(), token=newToken();
 const {data,error}=await admin.rpc("melior_beta_reserve",{p_email:email,p_language:language,p_token_hash:hashToken(token),p_ip_key:ipHash(req)});
 if(error)return reply({ok:false},503);
 if(!data)return reply(generic);
 const mail=confirmationEmail(token,language);
 const result=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"melior-beta-"+hashToken(token)},body:JSON.stringify({from:"Melior <support@melior.live>",to:[email],...mail}),signal:AbortSignal.timeout(10000)});
 // Preserve rate reservation on ambiguous failure; never send repeated mail.
 if(!result.ok)return reply({ok:false},503);
 return reply(generic);
 }catch{return reply({ok:false},503)}}
