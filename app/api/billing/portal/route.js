import {createAdminClient,getVerifiedSession,sameOrigin} from "@/lib/server-auth";
import {stripeConfig,stripeRequest,readSubscription} from "@/lib/stripe";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"}});
/** Stripe's hosted portal: change card, see invoices, cancel. */
export async function POST(req){
 const config=stripeConfig();if(!config)return json({error:"Not found"},404);
 if(!sameOrigin(req))return json({error:"Forbidden"},403);
 try{
  const session=await getVerifiedSession(req);if(!session)return json({error:"Unauthorized"},401);
  const admin=createAdminClient();if(!admin)return json({error:"Service unavailable"},503);
  const subscription=await readSubscription(admin,session.user.id);
  if(subscription?.provider!=="stripe"||!subscription.customer_id)return json({error:"no_subscription"},404);
  const portal=await stripeRequest(config.secret,"POST","billing_portal/sessions",{customer:subscription.customer_id,return_url:new URL(req.url).origin+"/"});
  return json({url:portal.url});
 }catch{return json({error:"Internal error"},500)}
}
