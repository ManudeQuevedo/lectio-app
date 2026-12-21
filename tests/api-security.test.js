import {test} from "node:test";
import assert from "node:assert/strict";
import {isAuthorizedAdmin,recentAuthentication} from "../lib/api-security.js";
test("admin requires immutable ID, confirmed email and AAL2",()=>{
 const id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",user={id,email:"support@melior.live",email_confirmed_at:"2026-12-20"};
 assert.ok(isAuthorizedAdmin(user,{aal:"aal2"},id));
 assert.equal(isAuthorizedAdmin(user,{aal:"aal1"},id),false);
 assert.equal(isAuthorizedAdmin(user,{aal:"aal2"},""),false);
 assert.equal(isAuthorizedAdmin({...user,email:"other@example.com"},{aal:"aal2"},id),false);
});
test("sensitive actions require recent MFA",()=>{
 assert.ok(recentAuthentication({aal:"aal2",amr:[{method:"totp",timestamp:999}]},1000));
 assert.equal(recentAuthentication({aal:"aal2",amr:[{method:"password",timestamp:999}]},1000),false);
 assert.equal(recentAuthentication({aal:"aal2",amr:[{method:"totp",timestamp:600}]},1000),false);
});
import {readBoundedBody, trustedRequestIp,sameOrigin} from "../lib/api-security.js";
test("body is bounded even without advertised content length",async()=>{
 const req=new Request("https://melior.live/api",{method:"POST",body:"x".repeat(20)});
 await assert.rejects(readBoundedBody(req,10));
 assert.equal((await readBoundedBody(new Request("https://melior.live/api",{method:"POST",body:"ok"}),10)).toString(),"ok");
});
test("only trusted edge IP and same-origin requests are accepted",()=>{
 const req=new Request("https://melior.live/api",{headers:{origin:"https://evil.test","x-forwarded-for":"1.2.3.4"}});
 assert.equal(trustedRequestIp(req,{production:true}),null);assert.equal(sameOrigin(req),false);
 const valid=new Request("https://melior.live/api",{headers:{origin:"https://melior.live","x-vercel-forwarded-for":"1.2.3.4"}});
 assert.equal(trustedRequestIp(valid,{production:true}),"1.2.3.4");assert.ok(sameOrigin(valid));
});
