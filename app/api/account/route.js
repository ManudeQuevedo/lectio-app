import {createAdminClient,getVerifiedSession,sameOrigin,recentAuthentication} from "@/lib/server-auth";
import {cancelBeforeDeletion} from "@/lib/stripe";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"}});
export async function DELETE(req){
 if(!sameOrigin(req))return json({error:"Forbidden"},403);
 try{
  const session=await getVerifiedSession(req);
  if(!session)return json({error:"Unauthorized"},401);
  if(!recentAuthentication(session.claims))return json({error:"reauthentication_needed"},403);
  const admin=createAdminClient();if(!admin)return json({error:"Service unavailable"},503);
  // Never delete an account that Stripe would keep charging.
  await cancelBeforeDeletion(admin,session.user.id);
  const {error}=await admin.auth.admin.deleteUser(session.user.id);
  return error?json({error:"Could not delete account"},500):json({ok:true});
 }catch{return json({error:"Internal error"},500)}
}
