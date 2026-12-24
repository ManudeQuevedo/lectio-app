import {createAdminClient,getVerifiedSession,sameOrigin} from "@/lib/server-auth";
import {stripeConfig,stripeRequest,checkoutParams,readSubscription} from "@/lib/stripe";
import {hasOpenSubscription} from "@/lib/billing";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"}});
export async function POST(req){
 const config=stripeConfig();if(!config)return json({error:"Not found"},404);
 if(!sameOrigin(req))return json({error:"Forbidden"},403);
 try{
  const session=await getVerifiedSession(req);if(!session)return json({error:"Unauthorized"},401);
  const admin=createAdminClient();if(!admin)return json({error:"Service unavailable"},503);
  const subscription=await readSubscription(admin,session.user.id);
  if(hasOpenSubscription(subscription))return json({error:"already_subscribed"},409);
  const language=new URL(req.url).searchParams.get("lang")==="en"?"en":"es";
  const checkout=await stripeRequest(config.secret,"POST","checkout/sessions",checkoutParams({user:session.user,subscription,config,origin:new URL(req.url).origin,language}));
  return json({url:checkout.url});
 }catch{return json({error:"Internal error"},500)}
}
