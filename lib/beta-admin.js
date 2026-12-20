import {validateBetaRejection} from "./beta-rejection.js";

// Privileged server operation. The caller must authenticate and authorize an admin.
export const BETA_ADMIN_EMAIL = "support@melior.live";
export function canManageBeta(user){return Boolean(user?.email_confirmed_at && user.email?.trim().toLowerCase()===BETA_ADMIN_EMAIL)}
export const BETA_STATES = ["pending", "verified", "inviting", "invited", "rejected"];
export const BETA_PAGE_SIZE = 25;
export const BETA_LIST_FIELDS = "email,language,status,created_at,verified_at,invited_at,rejection_reason,rejection_note,rejected_at";

export async function approveBetaRequest(admin, email, redirectTo) {
  // Atomic compare-and-set: only one concurrent approval can claim a verified request.
  const { data: row, error } = await admin.from("melior_beta_requests")
    .update({status:"inviting"}).eq("email",email).eq("status","verified")
    .select("email,language").maybeSingle();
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

export async function rejectBetaRequest(admin,email,reason,note) {
 const rejection=validateBetaRejection(reason,note);
 if(!rejection)return {status:400,code:"invalid_rejection_reason"};
 // Compare-and-set prevents rejection from racing an approval or invitation.
 const {data,error}=await admin.from("melior_beta_requests")
  .update({status:"rejected",rejection_reason:rejection.reason,rejection_note:rejection.note,rejected_at:new Date().toISOString()}).eq("email",email).eq("status","verified")
  .select("email").maybeSingle();
 if(error)return {status:503,code:"unavailable"};
 return data?{status:200,code:"rejected"}:{status:409,code:"not_verified"};
}
