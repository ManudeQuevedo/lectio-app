/** Log Resend delivery issues without personal data, tokens or API keys. */
export function logResendIssue(scope,detail={}){
 const safe={};
 if(detail.missingKey)safe.missingKey=true;
 if(Number.isInteger(detail.status))safe.status=detail.status;
 if(detail.reason)safe.reason=String(detail.reason).slice(0,80);
 console.warn("[melior-beta] "+scope,safe);
}
