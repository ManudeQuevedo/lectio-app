import {createAdminClient,requireAdmin} from "@/lib/server-auth";
import {validEmail,origin} from "@/lib/beta-server";
import {sendRejectionEmail} from "@/lib/beta-rejection-email";
import {approveBetaRequest,rejectBetaRequest,blockBetaFollowup,canManageBeta,BETA_STATES,BETA_PAGE_SIZE,BETA_LIST_FIELDS} from "@/lib/beta-admin";
import {logResendIssue} from "@/lib/resend-log";
export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});

export async function GET(req){
  try{
    if(!canManageBeta(await requireAdmin(req)))return reply({error:"forbidden"},403);
    const admin=createAdminClient();if(!admin)return reply({error:"unavailable"},503);
    const params=new URL(req.url).searchParams,status=params.get("status")||"verified";
    const page=Number(params.get("page")||0);
    if(!BETA_STATES.includes(status)||!Number.isSafeInteger(page)||page<0||page>10000)return reply({error:"invalid_request"},400);
    const {data,error,count}=await admin.from("melior_beta_requests")
      .select(BETA_LIST_FIELDS,{count:"exact"}).eq("status",status)
      .order("created_at",{ascending:false}).order("email",{ascending:true})
      .range(page*BETA_PAGE_SIZE,(page+1)*BETA_PAGE_SIZE-1);
    if(error)return reply({error:"unavailable"},503);
    return reply({rows:data||[],total:count||0,page,pageSize:BETA_PAGE_SIZE});
  }catch{return reply({error:"unavailable"},503)}
}

export async function POST(req){
  try{
    if(req.headers.get("origin")!==new URL(req.url).origin)return reply({error:"forbidden"},403);
    const actor=await requireAdmin(req);if(!canManageBeta(actor))return reply({error:"forbidden"},403);
    const admin=createAdminClient();if(!admin)return reply({error:"unavailable"},503);
    if(!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length")||0)>2048)return reply({error:"invalid_request"},400);
    const raw=await req.text();if(raw.length>2048)return reply({error:"invalid_request"},400);
    let body;try{body=JSON.parse(raw)}catch{return reply({error:"invalid_request"},400)}
    const email=typeof body?.email==="string"?body.email.trim().toLowerCase():"";
    if(!["approve","reject","reconsider","block_followup"].includes(body?.action)||!validEmail(email))return reply({error:"invalid_request"},400);
    // Resolve the trusted, configured redirect before claiming the request.
    if(body.action==="reject"&&!process.env.RESEND_API_KEY){logResendIssue("Beta rejection skipped: missing RESEND_API_KEY",{missingKey:true});return reply({error:"unavailable"},503)}
    const result=body.action==="reject"?await rejectBetaRequest(admin,email,body.reason,body.note,(row,mail)=>sendRejectionEmail(row,mail,{apiKey:process.env.RESEND_API_KEY})):body.action==="block_followup"?await blockBetaFollowup(admin,email):await approveBetaRequest(admin,email,origin()+"/?auth=signin",body.action==="reconsider");
    if(["invited","review_required","rejected","followup_blocked"].includes(result.code)){
      try{await admin.from("lectio_admin_audit").insert({admin_email:actor.email,action:result.code==="followup_blocked"?"beta_followup_blocked":result.code==="rejected"?"beta_rejected":result.code==="invited"?"beta_invited":"beta_invite_review",target:email})}catch{}
    }
    return result.status===200?reply({ok:true,mailStatus:result.mailStatus}):reply({error:result.code},result.status);
  }catch{return reply({error:"unavailable"},503)}
}
