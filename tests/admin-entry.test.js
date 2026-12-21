import test from "node:test";
import assert from "node:assert/strict";
import {isSupportEmail,verifiedSupportIdentity} from "../lib/admin-entry.js";
test("only the confirmed support identity can take the administrative entry path",()=>{
 const user={id:"admin",email:"support@melior.live",email_confirmed_at:"2026-12-20"};
 assert.ok(verifiedSupportIdentity(user,user));
 assert.ok(isSupportEmail({...user,email:"SUPPORT@MELIOR.LIVE"}));
 assert.equal(verifiedSupportIdentity(user,{...user,id:"other"}),false);
 assert.equal(verifiedSupportIdentity(user,{...user,email_confirmed_at:null}),false);
 assert.equal(verifiedSupportIdentity(user,{...user,email:"person@melior.live"}),false);
 assert.equal(isSupportEmail({email:"support@melior.live.example"}),false);
 assert.equal(isSupportEmail({user_metadata:{email:"support@melior.live"}}),false);
});
