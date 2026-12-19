import {publicMetadata} from "@/lib/seo";
import {redirect} from "next/navigation";
import LectioGate from "@/components/lectio-gate";
export const dynamic = "force-dynamic";
export async function generateMetadata({searchParams}){
 const {auth}=await searchParams;
 if(auth)return {title:"Sign in | Melior",description:"Sign in to your private Melior workspace.",robots:{index:false,follow:false}};
 return publicMetadata("en");
}
export default async function Page({searchParams}){
  const {auth}=await searchParams;
  if(auth==="signup")redirect("/beta");
  const entry=auth==="signin"?"signin":"landing";
  // Read server-side aliases as well as standard browser-prefixed config.
  // Only an HTTPS Supabase project URL and a publishable key may leave the server.
  const url=process.env.NEXT_SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"";
  const key=process.env.NEXT_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
  const configured=Boolean(url||key);
  let validUrl=false;
  try{const parsed=new URL(url);validUrl=parsed.protocol==="https:"&&!parsed.username&&!parsed.password&&parsed.pathname==="/"&&parsed.hostname.endsWith(".supabase.co")}catch{}
  const valid=validUrl&&key.startsWith("sb_publishable_");
  const vapid=process.env.LECTIO_VAPID_PUBLIC_KEY||"",captcha=process.env.LECTIO_TURNSTILE_SITE_KEY||"";
  const features={vapidPublicKey:/^[A-Za-z0-9_-]{87}$/.test(vapid)?vapid:"",turnstileSiteKey:/^0x[A-Za-z0-9_-]{10,100}$/.test(captcha)?captcha:"",usernameLogin:Boolean(process.env.LECTIO_SUPABASE_SECRET_KEY?.startsWith("sb_secret_")&&/^0x[A-Za-z0-9_-]{10,100}$/.test(captcha))};
  return <LectioGate entry={entry} features={features} config={valid?{url,key}:null} configurationError={configured&&!valid}/>;
}

