import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import {verifiedClaims,isAuthorizedAdmin, trustedRequestIp} from "./api-security.js";
export {sameOrigin,recentAuthentication} from "./api-security.js";

export function supabaseEnv() {
 const url=process.env.NEXT_SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"";
 const key=process.env.NEXT_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
 return {url,key,secret:process.env.SUPABASE_SECRET_KEY||""};
}
export function createAdminClient() {
 const {url,secret}=supabaseEnv();
 try{const u=new URL(url);if(u.protocol!=="https:"||!u.hostname.endsWith(".supabase.co")||u.pathname!=="/"||u.username||u.password||u.port||u.search||u.hash||!secret.startsWith("sb_secret_")) return null}catch{return null}
 return createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
function csrfSecret(){return process.env.LECTIO_CSRF_SECRET||process.env.CSRF_SECRET||process.env.SUPABASE_SECRET_KEY||""}
export function generateCsrfToken(){
 const secret=csrfSecret();if(!secret)return "";
 const ts=String(Math.floor(Date.now()/1000)),nonce=randomBytes(32).toString("hex");
 return [ts,nonce,createHmac("sha256",secret).update("csrf:"+ts+":"+nonce).digest("hex")].join(".");
}
export function validateCsrfToken(token,maxAgeSec=1800){
 const secret=csrfSecret();if(!secret||typeof token!=="string")return false;
 const parts=token.split(".");if(parts.length!==3)return false;
 const [ts,nonce,sig]=parts;
 if(!/^\d{10}$/.test(ts)||!(/^[a-f0-9]{64}$/.test(nonce))||!(/^[a-f0-9]{64}$/.test(sig)))return false;
 const age=Date.now()/1000-Number(ts);if(age< -5||age>maxAgeSec)return false;
 return timingSafeEqual(Buffer.from(sig,"hex"),createHmac("sha256",secret).update("csrf:"+ts+":"+nonce).digest());
}
export const CSRF_COOKIE="__Host-melior-csrf";
export function requestCsrfValid(req,token){
 const cookie=(req.headers.get("cookie")||"").split(/;\s*/).find(c=>c.startsWith(CSRF_COOKIE+"="))?.slice(CSRF_COOKIE.length+1);
 return typeof token==="string"&&cookie===token&&validateCsrfToken(token);
}
export function hashIp(ip){
 const secret=csrfSecret();if(!secret)throw Error("Rate limit unavailable");
 return createHmac("sha256",secret).update("rate:"+String(ip)).digest("hex");
}
export function ipKey(req){const ip=trustedRequestIp(req);return ip?hashIp(ip):null}
export async function reserveLimit(admin,scope,key){
 if(!key)return null;
 const {data,error}=await admin.rpc("lectio_reserve_api_limit",{p_scope:scope,p_key:key});
 if(error||typeof data!=="boolean")return null;
 return data;
}
/** Verify exact bearer with the Auth server BEFORE inspecting its claims. */
export async function getVerifiedSession(req,{enforceMfa=true}={}){
 const auth=req.headers.get("authorization")||"",token=auth.startsWith("Bearer ")?auth.slice(7).trim():"";
 if(!token||token.length>12000)return null;
 const admin=createAdminClient();if(!admin)return null;
 const {data,error}=await admin.auth.getUser(token);
 if(error||!data?.user||!data.user.email_confirmed_at)return null;
 const claims=verifiedClaims(token,data.user.id);if(!claims)return null;
 if(enforceMfa&&claims.aal!=="aal2"){
  const {data:factors,error:factorError}=await admin.auth.admin.mfa.listFactors({userId:data.user.id});
  if(factorError||!Array.isArray(factors?.factors)||factors.factors.some(f=>f.status==="verified"))return null;
 }
 return {user:data.user,claims};
}
export async function getAuthenticatedUser(req){return (await getVerifiedSession(req))?.user||null}
export async function requireAdminSession(req){
 const session=await getVerifiedSession(req);
 if(!session||!isAuthorizedAdmin(session.user,session.claims,process.env.MELIOR_ADMIN_USER_ID))return null;
 const admin=createAdminClient();if(!admin)return null;
 const {data,error}=await admin.auth.admin.mfa.listFactors({userId:session.user.id});
 return !error&&data?.factors?.some(f=>f.status==="verified")?session:null;
}
export async function requireAdmin(req){return (await requireAdminSession(req))?.user||null}
export async function verifyFeedbackCaptcha(req,token){
 const secret=process.env.MELIOR_TURNSTILE_SECRET_KEY;
 if(!secret||typeof token!=="string"||!token||token.length>2048)return false;
 const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret,response:token}),signal:AbortSignal.timeout(6000)});
 if(!response.ok)return false;
 const result=await response.json();
 return result.success===true&&result.action==="feedback"&&result.hostname===new URL(req.url).hostname;
}
