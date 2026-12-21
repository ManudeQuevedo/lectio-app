import {generateCsrfToken,CSRF_COOKIE} from "@/lib/server-auth";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(){
 const token=generateCsrfToken(),siteKey=process.env.LECTIO_TURNSTILE_SITE_KEY||"";
 const ready=Boolean(token&&/^0x[A-Za-z0-9_-]{10,100}$/.test(siteKey)&&process.env.MELIOR_TURNSTILE_SECRET_KEY);
 return Response.json(ready?{token,siteKey}:{error:"Unavailable"},{status:ready?200:503,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff",...(ready?{"Set-Cookie":CSRF_COOKIE+"="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=1800"}:{})}});
}
