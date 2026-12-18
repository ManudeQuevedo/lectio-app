import {createClient} from "@supabase/supabase-js";
let client,previous;
export function getSupabase(config){
  if(!config?.url||!config.key?.startsWith("sb_publishable_"))throw new Error("Utiliza exclusivamente una publishable key de Supabase.");
  if(!client||previous?.url!==config.url||previous?.key!==config.key){client=createClient(config.url,config.key);previous=config}
  return client;
}
