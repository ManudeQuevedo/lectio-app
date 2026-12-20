import {createAdminClient,requireAdmin} from "@/lib/server-auth";
import {validEmail,origin} from "@/lib/beta-server";
import {approveBetaRequest,rejectBetaRequest,canManageBeta,BETA_STATES,BETA_PAGE_SIZE,BETA_LIST_FIELDS} from "@/lib/beta-admin";
export const runtime = "nodejs";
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
    if(!["approve","reject"].includes(body?.action)||!validEmail(email))return reply({error:"invalid_request"},400);
    // Resolve the trusted, configured redirect before claiming the request.
    const result=body.action==="reject"?await rejectBetaRequest(admin,email,body.reason,body.note):await approveBetaRequest(admin,email,origin()+"/?auth=signin");
    if(["invited","review_required","rejected"].includes(result.code)){
      try{await admin.from("lectio_admin_audit").insert({admin_email:actor.email,action:result.code==="rejected"?"beta_rejected":result.code==="invited"?"beta_invited":"beta_invite_review",target:email})}catch{}
    }
    return result.status===200?reply({ok:true}):reply({error:result.code},result.status);
  }catch{return reply({error:"unavailable"},503)}
}
