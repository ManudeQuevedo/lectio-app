import {createClient} from "@supabase/supabase-js";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloudConfigured=Boolean(url&&key);
let client;
export function getSupabase(){
  if(!cloudConfigured) throw new Error("Supabase no está configurado.");
  if(!key.startsWith("sb_publishable_")) throw new Error("Utiliza exclusivamente una publishable key de Supabase.");
  return client??=createClient(url,key);
}
