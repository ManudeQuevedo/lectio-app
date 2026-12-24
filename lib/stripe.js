// Minimal Stripe REST client for web subscriptions; server only, no SDK.
import {createHmac,timingSafeEqual} from "node:crypto";
import {freeUntil,planFor,launchDate} from "./billing.js";

export function stripeConfig(env=process.env){
 const config={launch:launchDate(env),secret:env.STRIPE_SECRET_KEY||"",webhookSecret:env.STRIPE_WEBHOOK_SECRET||"",prices:{beta:env.STRIPE_PRICE_BETA||"",regular:env.STRIPE_PRICE_REGULAR||""}};
 const ready=config.launch&&config.secret&&config.webhookSecret&&config.prices.beta&&config.prices.regular;
 return ready?config:null;
}
export async function stripeRequest(secret,method,path,params){
 const response=await fetch("https://api.stripe.com/v1/"+path,{method,headers:{Authorization:"Bearer "+secret},body:params?new URLSearchParams(params):undefined,signal:AbortSignal.timeout(8000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(Error("stripe_"+response.status),{status:response.status,code:data.error?.code});
 return data;
}
export function checkoutParams({user,subscription,config,origin,language="es",now=new Date()}){
 const createdAt=user.created_at,plan=planFor({createdAt,launch:config.launch,subscription});
 const params={mode:"subscription",locale:language==="en"?"en":"es-419","line_items[0][price]":config.prices[plan],"line_items[0][quantity]":"1",client_reference_id:user.id,"subscription_data[metadata][user_id]":user.id,"subscription_data[metadata][plan]":plan,success_url:origin+"/?billing=success",cancel_url:origin+"/?billing=cancelled"};
 if(subscription?.customer_id)params.customer=subscription.customer_id;else params.customer_email=user.email;
 // Free months still pending become a Stripe trial, which must end at least 48 hours ahead.
 const free=freeUntil(createdAt,config.launch);
 if(free&&free>now&&plan==="beta")params["subscription_data[trial_end]"]=String(Math.floor(Math.max(free.getTime(),now.getTime()+49*3600000)/1000));
 return params;
}
export function verifyWebhook(body,header,secret,now=Date.now()/1000){
 const parts=String(header||"").split(",").map(part=>part.split("="));
 const timestamp=parts.find(([k])=>k==="t")?.[1];
 if(!secret||!/^\d+$/.test(timestamp||"")||Math.abs(now-Number(timestamp))>300)return false;
 const expected=createHmac("sha256",secret).update(timestamp+"."+body).digest();
 return parts.some(([k,v])=>k==="v1"&&/^[a-f0-9]{64}$/.test(v||"")&&timingSafeEqual(Buffer.from(v,"hex"),expected));
}
/** The database row for a Stripe subscription, or null if it is not one of ours. */
export function subscriptionRow(sub){
 const userId=sub?.metadata?.user_id;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId||""))return null;
 const end=sub.items?.data?.[0]?.current_period_end??sub.current_period_end;
 return {user_id:userId,provider:"stripe",status:sub.status,plan:sub.metadata.plan==="beta"?"beta":"regular",customer_id:typeof sub.customer==="string"?sub.customer:sub.customer?.id,subscription_id:sub.id,
  // An ended subscription grants no more time, even if it was cut before its period closed.
  current_period_end:sub.status==="canceled"?new Date((sub.ended_at||0)*1000).toISOString():end?new Date(end*1000).toISOString():null,
  cancel_at_period_end:Boolean(sub.cancel_at_period_end||sub.cancel_at),updated_at:new Date().toISOString()};
}
export async function readSubscription(admin,userId){
 const {data,error}=await admin.from("lectio_subscriptions").select("*").eq("user_id",userId).maybeSingle();
 if(error)throw error;return data;
}
/** Stops future charges before an account is deleted. Throws if Stripe could not confirm it. */
export async function cancelBeforeDeletion(admin,userId,env=process.env){
 const secret=env.STRIPE_SECRET_KEY;if(!secret)return;
 const row=await readSubscription(admin,userId);
 if(row?.provider!=="stripe"||!row.subscription_id||row.status==="canceled")return;
 try{await stripeRequest(secret,"DELETE","subscriptions/"+encodeURIComponent(row.subscription_id))}
 catch(error){if(error.code!=="resource_missing")throw error}
}
