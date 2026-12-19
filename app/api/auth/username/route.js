import {createClient} from "@supabase/supabase-js";
import {createHmac} from "node:crypto";
import {normalizeUsername,validUsername} from "@/lib/account";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const response=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private"}});
const fail=(status=401)=>response({error:"Unable to sign in."},status);
export async function POST(req){
 try{
  const url=process.env.NEXT_SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"";
  const key=process.env.NEXT_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
  const secret=process.env.LECTIO_SUPABASE_SECRET_KEY||"";
  const sitekey=process.env.LECTIO_TURNSTILE_SITE_KEY||"";
  if(!secret.startsWith("sb_secret_")||!key.startsWith("sb_publishable_")||!sitekey)return fail(503);
  const parsed=new URL(url);
  if(parsed.protocol!=="https:"||!parsed.hostname.endsWith(".supabase.co")||parsed.pathname!=="/"||parsed.username||parsed.password)return fail(503);
  if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return fail(403);
  if(Number(req.headers.get("content-length")||0)>4096)return fail(400);
  const body=await req.text();if(body.length>4096)return fail(400);
  const {identifier,password,captchaToken}=JSON.parse(body),username=normalizeUsername(identifier);
  if(!validUsername(username)||typeof password!=="string"||!password||password.length>1024||typeof captchaToken!=="string"||!captchaToken||captchaToken.length>2048)return fail(400);
  const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
  const admin=createClient(url,secret,opts),hash=createHmac("sha256",secret).update(username).digest("hex");
  const {data:allowed,error:rateError}=await admin.rpc("lectio_username_attempt",{p_key:hash});
  if(rateError)return fail(503);if(!allowed)return fail(429);
  const {data:profile,error:profileError}=await admin.from("lectio_profiles").select("user_id").eq("username",username).maybeSingle();
  if(profileError)return fail(503);
  // Never expose the username-to-email mapping. Unknown names still follow
  // the password verification path and receive the same generic failure.
  let email="unknown-"+hash.slice(0,32)+"@lectio.invalid";
  if(profile){const {data,error}=await admin.auth.admin.getUserById(profile.user_id);if(!error&&data?.user?.email)email=data.user.email}
  const auth=createClient(url,key,opts);
  const {data,error}=await auth.auth.signInWithPassword({email,password,options:{captchaToken}});
  if(error?.status===429)return fail(429);
  if(error||!profile||!data?.session||data.user?.id!==profile.user_id)return fail();
  // Password only; existing factors are challenged by the client and enforced
  // by database RLS. Return only the session credentials to this same-origin client.
  return response({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
 }catch{return fail(400)}
}
