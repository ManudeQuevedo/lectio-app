import LectioGate from "@/components/lectio-gate";
export const dynamic = "force-dynamic";
export default function Page(){
  // Read server-side aliases as well as standard browser-prefixed config.
  // Only an HTTPS Supabase project URL and a publishable key may leave the server.
  const url=process.env.NEXT_SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"";
  const key=process.env.NEXT_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
  const configured=Boolean(url||key);
  let validUrl=false;
  try{const parsed=new URL(url);validUrl=parsed.protocol==="https:"&&!parsed.username&&!parsed.password&&parsed.pathname==="/"&&parsed.hostname.endsWith(".supabase.co")}catch{}
  const valid=validUrl&&key.startsWith("sb_publishable_");
  return <LectioGate config={valid?{url,key}:null} configurationError={configured&&!valid}/>;
}
