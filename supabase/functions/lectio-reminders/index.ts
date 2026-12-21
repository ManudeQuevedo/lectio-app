import {createClient} from "npm:@supabase/supabase-js@2.118.0";
import webpush from "npm:web-push@4.0.0";
import {allowedEndpoint} from "../_shared/push-endpoints.js";
const env=(name:string)=>Deno.env.get(name)||"";
const secret=env("LECTIO_CRON_SECRET");
const encoder=new TextEncoder();
async function authorized(req:Request){
 const timestamp=req.headers.get("x-lectio-timestamp")||"",signature=req.headers.get("x-lectio-signature")||"";
 if(secret.length<32||!/^\d{10}$/.test(timestamp)||!(/^[a-f0-9]{64}$/.test(signature))||Math.abs(Date.now()/1000-Number(timestamp))>300)return false;
 const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
 const sig=new Uint8Array(signature.match(/../g)!.map(x=>parseInt(x,16)));
 return crypto.subtle.verify("HMAC",key,sig,encoder.encode(timestamp));
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 if(!await authorized(req))return new Response("Unauthorized",{status:401});
 try{
  webpush.setVapidDetails(env("LECTIO_VAPID_SUBJECT"),env("LECTIO_VAPID_PUBLIC_KEY"),env("LECTIO_VAPID_PRIVATE_KEY"));
  const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:due,error}=await db.rpc("lectio_claim_due_reminders");
  if(error)throw error;
  let delivered=0,failed=0;
  for(let i=0;i<(due||[]).length;i+=5){
   await Promise.all(due.slice(i,i+5).map(async(r:any)=>{
    const {data:devices,error}=await db.from("lectio_push_subscriptions").select("endpoint,p256dh,auth").eq("user_id",r.user_id);
    if(error){failed++;return}
    await Promise.all((devices||[]).map(async(d:any)=>{
     if(!allowedEndpoint(d.endpoint)){failed++;return}
     try{await webpush.sendNotification({endpoint:d.endpoint,keys:{p256dh:d.p256dh,auth:d.auth}},JSON.stringify({title:"Melior",body:"Open Melior · Abre Melior",tag:"melior-reminder"}),{TTL:300,timeout:8000,urgency:"normal"});delivered++}
     catch(e:any){failed++;if(e.statusCode===404||e.statusCode===410)await db.from("lectio_push_subscriptions").delete().eq("endpoint",d.endpoint).eq("user_id",r.user_id)}
    }));
   }));
  }
  return Response.json({delivered,failed});
 }catch{return new Response("Dispatch failed",{status:500})}
});
