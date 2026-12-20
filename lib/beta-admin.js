import {buildRejectionEmail} from "./beta-rejection-email.js";
import {validateBetaRejection} from "./beta-rejection.js";

// Privileged server operation. The caller must authenticate and authorize an admin.
export const BETA_ADMIN_EMAIL = "support@melior.live";
export function canManageBeta(user){return Boolean(user?.email_confirmed_at && user.email?.trim().toLowerCase()===BETA_ADMIN_EMAIL)}
export const BETA_STATES = ["pending", "verified", "inviting", "invited", "rejected"];
export const BETA_PAGE_SIZE = 25;
export const BETA_LIST_FIELDS = "email,language,status,created_at,verified_at,invited_at,rejection_reason,rejection_note,rejected_at,rejection_mail_status,rejection_mail_id,rejection_mail_at,rejection_mail_subject,rejection_mail_text,followup_blocked";

export async function approveBetaRequest(admin, email, redirectTo, reconsider=false) {
  // Atomic compare-and-set: only one concurrent approval can claim a verified request.
  let claim=admin.from("melior_beta_requests").update({status:"inviting"}).eq("email",email).eq("status",reconsider?"rejected":"verified");
  if(reconsider)claim=claim.in("rejection_reason",["capacity","scope"]).eq("rejection_mail_status","accepted").eq("followup_blocked",false);
  const { data: row, error } = await claim.select("email,language").maybeSingle();
  if (error) return {status:503, code:"unavailable"};
  if (!row) return {status:409, code:"not_verified"};
  try {
    const {error: inviteError} = await admin.auth.admin.inviteUserByEmail(row.email, {
      data:{language:row.language}, redirectTo
    });
    if (inviteError) return {status:502,code:"review_required"};
    const {data: marked,error: markError} = await admin.from("melior_beta_requests")
      .update({status:"invited",invited_at:new Date().toISOString()})
      .eq("email",row.email).eq("status","inviting").select("email").maybeSingle();
    if (markError || !marked) return {status:502,code:"review_required"};
    return {status:200,code:"invited"};
  } catch {
    // Delivery may already have occurred. Keep the claim and never automatically retry.
    return {status:502,code:"review_required"};
  }
}

export async function rejectBetaRequest(admin,email,reason,note,sendMail) {
 const rejection=validateBetaRejection(reason,note);
 if(!rejection)return {status:400,code:"invalid_rejection_reason"};
 const rejectedAt=new Date().toISOString();
 const {data:row,error}=await admin.from("melior_beta_requests")
  .update({status:"rejected",rejection_reason:rejection.reason,rejection_note:rejection.note,rejected_at:rejectedAt,rejection_mail_status:"sending"})
  .eq("email",email).eq("status","verified").select("email,language,rejection_reason,rejection_note,rejected_at").maybeSingle();
 if(error)return {status:503,code:"unavailable"};
 if(!row)return {status:409,code:"not_verified"};
 const claimed={...row,rejection_reason:rejection.reason,rejection_note:rejection.note,rejected_at:rejectedAt};
 // Save the exact outgoing subject and plain text before attempting delivery.
 const update=patch=>admin.from("melior_beta_requests").update(patch).eq("email",email).eq("status","rejected").eq("rejection_mail_status","sending").eq("rejected_at",rejectedAt).select("email").maybeSingle();
 let id=null;
 try{
  const mail=buildRejectionEmail(claimed);
  const saved=await update({rejection_mail_subject:mail.subject,rejection_mail_text:mail.text});
  if(!saved.error&&saved.data&&sendMail)id=await sendMail(claimed,mail);
 }catch{}
 try{
  const marked=await update(id?{rejection_mail_status:"accepted",rejection_mail_id:id,rejection_mail_at:new Date().toISOString()}:{rejection_mail_status:"review_required"});
  if(marked.error||!marked.data)return {status:200,code:"rejected",mailStatus:"review_required"};
 }catch{return {status:200,code:"rejected",mailStatus:"review_required"}}
 return {status:200,code:"rejected",mailStatus:id?"accepted":"review_required"};
}

// Honor opt-outs received by support before a one-to-one reconsideration.
export async function blockBetaFollowup(admin,email){
 const {data,error}=await admin.from("melior_beta_requests").update({followup_blocked:true}).eq("email",email).eq("status","rejected").select("email").maybeSingle();
 return error?{status:503,code:"unavailable"}:data?{status:200,code:"followup_blocked"}:{status:409,code:"not_verified"};
}
