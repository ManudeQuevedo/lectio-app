import test from "node:test";
import assert from "node:assert/strict";
import {approveBetaRequest,rejectBetaRequest,BETA_LIST_FIELDS,canManageBeta} from "../lib/beta-admin.js";

function mockAdmin({status="verified",failSend=false,failMark=false}={}){
 let current=status;const sent=[];
 return {sent,get status(){return current},from(table){
  assert.equal(table,"melior_beta_requests");
  let patch,expected,email;
  const query={update(value){patch=value;return this},eq(field,value){if(field==="status")expected=value;if(field==="email")email=value;return this},select(){return this},async maybeSingle(){
   if(current!==expected)return {data:null,error:null};
   if(patch.status==="invited"&&failMark)return {data:null,error:{}};
   current=patch.status;return {data:{email,language:"es"},error:null};
  }};return query;
 },auth:{admin:{async inviteUserByEmail(email,opts){sent.push({email,opts});return {error:failSend?{}:null}}}}};
}
test("only one concurrent approval sends the invitation and language is preserved",async()=>{
 const admin=mockAdmin(),email="test@example.com",url="https://melior.live/?auth=signin";
 const results=await Promise.all([approveBetaRequest(admin,email,url),approveBetaRequest(admin,email,url)]);
 assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
 assert.equal(admin.sent.length,1);assert.equal(admin.status,"invited");
 assert.deepEqual(admin.sent[0],{email,opts:{data:{language:"es"},redirectTo:url}});
});
test("pending, inviting and invited requests cannot be approved",async()=>{
 for(const status of ["pending","inviting","invited","rejected"]){
  const admin=mockAdmin({status});assert.equal((await approveBetaRequest(admin,"test@example.com","https://melior.live")).status,409);assert.equal(admin.sent.length,0);
 }
});
test("uncertain delivery or failed status update leaves the claim, blocking duplicate invites",async()=>{
 for(const option of [{failSend:true},{failMark:true}]){
  const admin=mockAdmin(option);
  assert.equal((await approveBetaRequest(admin,"test@example.com","https://melior.live")).code,"review_required");assert.equal(admin.status,"inviting");
  assert.equal((await approveBetaRequest(admin,"test@example.com","https://melior.live")).status,409);assert.equal(admin.sent.length,1);
 }
});
test("admin list omits verification secrets",()=>{assert.doesNotMatch(BETA_LIST_FIELDS,/token|secret|hash/);});

import {readFileSync} from "node:fs";
test("both admin endpoints gate database operations behind server authorization",()=>{
 const route=readFileSync(new URL("../app/api/admin/beta/route.js",import.meta.url),"utf8");
 for(const method of ["GET","POST"]){
 const body=route.split("export async function "+method+"(req)")[1].split("export async function")[0];
 assert.ok(body.indexOf("requireAdmin(req)")>=0);
 assert.ok(body.indexOf("requireAdmin(req)")<body.indexOf("createAdminClient()"));
 }
 assert.match(route,/req\.headers\.get\("origin"\)!==new URL\(req\.url\)\.origin/);
});

test("beta management requires the verified support email, not another admin",()=>{
 assert.equal(canManageBeta({email:"support@melior.live",email_confirmed_at:"2026-12-19"}),true);
 assert.equal(canManageBeta({email:"other@melior.live",email_confirmed_at:"2026-12-19"}),false);
 assert.equal(canManageBeta({email:"support@melior.live"}),false);
 assert.equal(canManageBeta(null),false);
});

test("rejection is atomic, does not invite, and blocks later approval",async()=>{
 const admin=mockAdmin(),email="test@example.com";
 assert.deepEqual(await rejectBetaRequest(admin,email),{status:200,code:"rejected"});
 assert.equal(admin.status,"rejected");
 assert.equal((await rejectBetaRequest(admin,email)).status,409);
 assert.equal((await approveBetaRequest(admin,email,"https://melior.live")).status,409);
 assert.equal(admin.sent.length,0);
});
test("simultaneous rejection and approval cannot both succeed",async()=>{
 const admin=mockAdmin(),email="test@example.com";
 const results=await Promise.all([rejectBetaRequest(admin,email),approveBetaRequest(admin,email,"https://melior.live")]);
 assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);assert.equal(admin.sent.length,0);
});
