import {createAdminClient} from "@/lib/server-auth";
import {readBoundedBody} from "@/lib/api-security";
import {stripeConfig,stripeRequest,verifyWebhook,subscriptionRow,readSubscription} from "@/lib/stripe";
import {hasOpenSubscription} from "@/lib/billing";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private"}});
export async function POST(req){
 const config=stripeConfig();if(!config)return json({error:"Not found"},404);
 let event;
 try{
  const body=(await readBoundedBody(req,262144)).toString("utf8");
  if(!verifyWebhook(body,req.headers.get("stripe-signature"),config.webhookSecret))return json({error:"Invalid signature"},400);
  event=JSON.parse(body);
 }catch{return json({error:"Invalid request"},400)}
 if(!String(event.type).startsWith("customer.subscription."))return json({received:true});
 try{
  // Read the current subscription instead of trusting the event, so late or repeated events cannot undo newer state.
  const current=await stripeRequest(config.secret,"GET","subscriptions/"+encodeURIComponent(event.data.object.id));
  const row=subscriptionRow(current);if(!row)return json({received:true});
  const admin=createAdminClient();if(!admin)return json({error:"Service unavailable"},503);
  const stored=await readSubscription(admin,row.user_id);
  // An old subscription must not overwrite a different one that is still open.
  if(stored&&stored.subscription_id!==row.subscription_id&&hasOpenSubscription(stored)&&!hasOpenSubscription(row))return json({received:true});
  const {error}=await admin.from("lectio_subscriptions").upsert(row,{onConflict:"user_id"});
  // 23503: the account was deleted, so there is nothing left to record.
  if(error&&error.code!=="23503")throw error;
  return json({received:true});
 }catch{return json({error:"Internal error"},500)}
}
