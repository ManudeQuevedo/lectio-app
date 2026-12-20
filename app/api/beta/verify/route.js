import {adminClient,bodyOf,hashToken,origin,reply} from "@/lib/beta-server";
import {notifyBetaAdmin,verifyAndNotifyBeta} from "@/lib/beta-notification";
export const runtime="nodejs";
export const maxDuration=30;
export async function POST(req){
 try {
  const {token}=await bodyOf(req);
  if(typeof token!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false},400);
  const result=await verifyAndNotifyBeta(adminClient(),hashToken(token),eventHash=>notifyBetaAdmin({
   origin:origin(),eventHash,apiKey:process.env.RESEND_API_KEY
  }));
  return reply({ok:result.ok},result.status);
 }catch{return reply({ok:false},503)}
}
