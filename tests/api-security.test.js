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
