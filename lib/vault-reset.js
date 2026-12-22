// Vault reset flow shared by the server routes and the UI. Nothing here touches keys.
export const CONFIRM_WORDS=["START OVER","EMPEZAR DE CERO"];
export const validConfirmation=s=>CONFIRM_WORDS.includes(String(s||"").trim().toUpperCase());

/** Turns the latest request row into what the owner is allowed to see and do. */
export function resetView(row,now=Date.now()){
 if(!row||!["requested","approved"].includes(row.status))return {status:"none"};
 if(row.status==="requested")return {status:"requested"};
 if(Date.parse(row.expires_at)<=now)return {status:"none"};
 return {status:Date.parse(row.available_at)<=now?"ready":"waiting",availableAt:row.available_at,expiresAt:row.expires_at};
}

/** Browser helper for /api/account/vault-reset. Errors carry the server code. */
export async function callVaultReset(client,method,body,send=fetch){
 const {data}=await client.auth.getSession();
 const token=data?.session?.access_token;
 if(!token)throw Object.assign(Error("No session"),{code:"unauthorized"});
 const response=await send("/api/account/vault-reset",{method,cache:"no-store",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(Error("Request failed"),{code:result.error||"unavailable"});
 return result;
}
