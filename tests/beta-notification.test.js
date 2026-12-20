import test from "node:test";
import assert from "node:assert/strict";
import {betaAdminEmail,notifyBetaAdmin,verifyAndNotifyBeta} from "../lib/beta-notification.js";
const origin="https://melior.live",eventHash="a".repeat(64);
test("admin email is sent only to fixed support address and links to authenticated admin",()=>{
 const m=betaAdminEmail(origin);
 assert.deepEqual(m.to,["support@melior.live"]);
 assert.match(m.html,/https:\/\/melior\.live\/admin#beta-admin-title/);
 assert.match(m.text,/https:\/\/melior\.live\/admin#beta-admin-title/);
 assert.doesNotMatch(m.html,/token=|approve=|reject=/);
});
test("transient failures retry with identical payload and idempotency key",async()=>{
 const calls=[];
 const ok=await notifyBetaAdmin({origin,eventHash,apiKey:"test",pause:async()=>{},send:async(url,opts)=>{calls.push({url,body:opts.body,headers:opts.headers});return calls.length===1?{ok:false,status:503}:{ok:true,status:200}}});
 assert.equal(ok,true);assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);
 assert.equal(calls[0].headers["Idempotency-Key"],"melior-beta-admin-"+eventHash);
});
test("permanent failures and missing credentials do not retry",async()=>{
 let calls=0;const send=async()=>{calls++;return {ok:false,status:401}};
 assert.equal(await notifyBetaAdmin({origin,eventHash,apiKey:"",send}),false);
 assert.equal(await notifyBetaAdmin({origin,eventHash,apiKey:"test",send}),false);
 assert.equal(calls,1);
});
test("only the winning verification triggers the notification",async()=>{
 let verified=false,calls=0;
 const admin={async rpc(name,args){assert.equal(name,"melior_beta_verify");assert.equal(args.p_hash,eventHash);if(verified)return {data:false};verified=true;return {data:true}}};
 const notify=async()=>{calls++;return true};
 const results=await Promise.all([verifyAndNotifyBeta(admin,eventHash,notify),verifyAndNotifyBeta(admin,eventHash,notify)]);
 assert.deepEqual(results.map(x=>x.status).sort(),[200,400]);assert.equal(calls,1);
});
test("notification failure does not undo successful verification",async()=>{
 const admin={rpc:async()=>({data:true})};
 assert.deepEqual(await verifyAndNotifyBeta(admin,eventHash,async()=>{throw Error("offline")}),{ok:true,status:200});
});
test("database error does not send notification",async()=>{
 const admin={rpc:async()=>({error:{}})};
 assert.deepEqual(await verifyAndNotifyBeta(admin,eventHash,async()=>assert.fail("unexpected notification")),{ok:false,status:503});
});
