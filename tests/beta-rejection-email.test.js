import test from "node:test";
import assert from "node:assert/strict";
import {buildRejectionEmail,sendRejectionEmail} from "../lib/beta-rejection-email.js";
const row={email:"test@example.com",rejection_reason:"capacity",rejection_note:null,rejected_at:"2026-12-20T00:00:00.000Z",language:"es"};
test("localized rejection templates and HTML escaping",()=>{
 for(const lang of ["es","en"]){const m=buildRejectionEmail({...row,language:lang});assert.deepEqual(m.to,[row.email]);assert.match(m.html,new RegExp('lang="'+lang+'"'));assert.ok(m.text.includes(lang==="es"?"plazas":"places"));}
 const custom=buildRejectionEmail({...row,rejection_reason:"other",rejection_note:"<script>alert(1)</script>"});
 assert.doesNotMatch(custom.html,/<script>/);assert.match(custom.html,/&lt;script&gt;/);
});
test("retry reuses exact payload and idempotency key",async()=>{
 const calls=[];const mail=buildRejectionEmail(row);
 const id=await sendRejectionEmail(row,mail,{apiKey:"test",pause:async()=>{},send:async(url,opts)=>{calls.push([opts.body,opts.headers]);return calls.length===1?{ok:false,status:503}:{ok:true,json:async()=>({id:"mail-1"})}}});
 assert.equal(id,"mail-1");assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);
});
