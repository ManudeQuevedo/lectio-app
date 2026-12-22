import {createAdminClient,getVerifiedSession,sameOrigin,recentAuthentication} from "@/lib/server-auth";
import {readBoundedBody} from "@/lib/api-security";
import {resetView,validConfirmation} from "@/lib/vault-reset";
import {sendVaultEmail,resetRequestedEmail,resetCompletedEmail,appOrigin} from "@/lib/vault-reset-email";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"}});

// The account is always taken from the verified session, never from the request.
async function context(req,{write=true}={}){
 if(write&&!sameOrigin(req))return {error:json({error:"forbidden"},403)};
 const session=await getVerifiedSession(req);
 if(!session)return {error:json({error:"unauthorized"},401)};
 const admin=createAdminClient();
 if(!admin)return {error:json({error:"unavailable"},503)};
 return {session,admin,id:session.user.id,email:session.user.email};
}
async function view(admin,id){
 const {data,error}=await admin.from("lectio_vault_resets").select("status,available_at,expires_at").eq("user_id",id).order("requested_at",{ascending:false}).limit(1).maybeSingle();
 if(error)throw error;
 return resetView(data);
}
const handle=(fn,options)=>async req=>{
 try{const ctx=await context(req,options);return ctx.error||await fn(req,ctx)}
 catch{return json({error:"unavailable"},503)}
};

export const GET=handle(async(req,{admin,id})=>json(await view(admin,id)),{write:false});

export const POST=handle(async(req,{admin,id,email})=>{
 const {data,error}=await admin.rpc("lectio_request_vault_reset",{p_user:id});
 if(error)throw error;
 if(data==="no_vault")return json({error:"no_vault"},409);
 if(data==="limited")return json({error:"limited"},429);
 // Retrying while a request is open resends the notice only if it is still unreviewed.
 const current=await view(admin,id);
 const notified=data==="ok"?await sendVaultEmail(resetRequestedEmail({userEmail:email,origin:appOrigin()})):true;
 return json({...current,notified});
});

export const DELETE=handle(async(req,{admin,id})=>{
 const {error}=await admin.rpc("lectio_cancel_vault_reset",{p_user:id});
 if(error)throw error;
 return json({status:"none"});
});

export const PUT=handle(async(req,{session,admin,id,email})=>{
 if(!recentAuthentication(session.claims))return json({error:"reauthentication_needed"},403);
 const body=JSON.parse((await readBoundedBody(req,256)).toString("utf8"));
 if(!validConfirmation(body?.confirm))return json({error:"confirmation"},400);
 const {data,error}=await admin.rpc("lectio_execute_vault_reset",{p_user:id});
 if(error)throw error;
 if(data!=="ok")return json({error:"not_ready"},409);
 // Other devices still hold the old key; end their sessions. The reset already happened either way.
 try{await admin.auth.admin.signOut(req.headers.get("authorization").slice(7).trim(),"others")}catch{}
 await sendVaultEmail(resetCompletedEmail({userEmail:email,origin:appOrigin()}));
 return json({ok:true});
});
