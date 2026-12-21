// UI routing only. The admin API must independently authorize every request.
export const SUPPORT_EMAIL="support@melior.live";
export function isSupportEmail(user){return typeof user?.email==="string"&&user.email.toLowerCase()===SUPPORT_EMAIL}
export function verifiedSupportIdentity(sessionUser,verifiedUser){
 return isSupportEmail(sessionUser)&&isSupportEmail(verifiedUser)&&Boolean(verifiedUser.email_confirmed_at)&&verifiedUser.id===sessionUser.id;
}
