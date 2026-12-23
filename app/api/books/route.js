import {getVerifiedSession,supabaseEnv} from "@/lib/server-auth";
import {readBoundedBody} from "@/lib/api-security";
import {catalogueRequest} from "@/lib/books-server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const HEADERS={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const reply=(body,status=200)=>Response.json(body,{status,headers:HEADERS});
// POST only: queries and ISBNs stay out of URLs, and so out of access logs.
// Signed-in people only; a bearer token, not a cookie, so the iOS app can call it too.
export async function POST(req){
 const local=!supabaseEnv().url&&process.env.NODE_ENV!=="production";
 if(!local&&!await getVerifiedSession(req).catch(()=>null))return reply({error:"unauthorized"},401);
 let body;
 try{body=JSON.parse((await readBoundedBody(req,2048)).toString("utf8"))}catch{return reply({error:"invalid_request"},400)}
 try{return reply(await catalogueRequest(body))}
 catch(error){
  const invalid=/^invalid_/.test(error?.message||"");
  return reply({error:invalid?error.message:"catalogue_unavailable"},invalid?400:502);
 }
}
