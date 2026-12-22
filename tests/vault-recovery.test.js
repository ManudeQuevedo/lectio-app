import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createVault,unlockWithPassphrase,unlockWithRecovery,encryptJSON,decryptJSON} from "../lib/crypto.js";
import {openDataKey,changePassphrase,renewRecoveryKey} from "../lib/vault-keys.js";
import {resetView,validConfirmation,callVaultReset} from "../lib/vault-reset.js";
import {resetRequestedEmail,resetApprovedEmail,sendVaultEmail} from "../lib/vault-reset-email.js";

const fast={iterations:100000,recoveryIterations:10000};
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("changing the passphrase keeps the data readable and retires the old one",async()=>{
 const {record,recoveryKey,key}=await createVault("first passphrase long enough",fast);
 const saved=await encryptJSON(key,{note:"mine"});
 for(const secret of ["first passphrase long enough",recoveryKey]){
  const next=await changePassphrase(record,secret,"second passphrase long enough",100000);
  assert.deepEqual(await decryptJSON(await unlockWithPassphrase(next,"second passphrase long enough"),saved),{note:"mine"});
  await assert.rejects(unlockWithPassphrase(next,"first passphrase long enough"));
  assert.ok(await unlockWithRecovery(next,recoveryKey));
 }
});
test("a new recovery key replaces the previous one and wrong secrets are rejected",async()=>{
 const {record,recoveryKey}=await createVault("first passphrase long enough",fast);
 const result=await renewRecoveryKey(record,"first passphrase long enough",10000);
 assert.notEqual(result.recoveryKey,recoveryKey);
 assert.ok(await unlockWithRecovery(result.record,result.recoveryKey));
 await assert.rejects(unlockWithRecovery(result.record,recoveryKey));
 await assert.rejects(openDataKey(record,"not the passphrase at all"),{code:"SECRET"});
});
test("reset view only offers execution inside the approved window",()=>{
 const now=Date.parse("2026-12-22T00:00:00Z");
 const row={status:"approved",available_at:"2026-12-23T00:00:00Z",expires_at:"2026-12-30T00:00:00Z"};
 assert.equal(resetView(null,now).status,"none");
 assert.equal(resetView({status:"requested"},now).status,"requested");
 assert.equal(resetView(row,now).status,"waiting");
 assert.equal(resetView(row,Date.parse("2026-12-24T00:00:00Z")).status,"ready");
 assert.equal(resetView(row,Date.parse("2026-12-31T00:00:00Z")).status,"none");
 for(const status of ["cancelled","rejected","completed","expired"])assert.equal(resetView({...row,status},now).status,"none");
 assert.equal(validConfirmation(" empezar de cero "),true);
 assert.equal(validConfirmation("yes"),false);
});
test("client sends the session token and surfaces server codes",async()=>{
 const client={auth:{getSession:async()=>({data:{session:{access_token:"t"}}})}};
 const ok=async(url,options)=>{assert.equal(url,"/api/account/vault-reset");assert.equal(options.headers.Authorization,"Bearer t");return {ok:true,json:async()=>({status:"none"})}};
 assert.deepEqual(await callVaultReset(client,"GET",undefined,ok),{status:"none"});
 await assert.rejects(callVaultReset(client,"PUT",{},async()=>({ok:false,json:async()=>({error:"not_ready"})})),{code:"not_ready"});
 await assert.rejects(callVaultReset({auth:{getSession:async()=>({data:{}})}},"GET"),{code:"unauthorized"});
});
test("emails go to the right inbox and report failure without a key",async()=>{
 const requested=resetRequestedEmail({userEmail:"a@example.com",origin:"https://melior.live"});
 assert.deepEqual(requested.to,["support@melior.live"]);
 assert.equal(requested.reply_to,"a@example.com");
 const approved=resetApprovedEmail({userEmail:"a@example.com",origin:"https://melior.live",availableAt:"2026-12-24T00:00:00Z",expiresAt:"2026-12-31T00:00:00Z"});
 assert.deepEqual(approved.to,["a@example.com"]);
 assert.match(approved.text,/cancela la solicitud/);
 assert.equal(await sendVaultEmail(approved,{apiKey:""}),false);
 assert.equal(await sendVaultEmail(approved,{apiKey:"k",send:async()=>({ok:false})}),false);
});
test("routes keep their authorization checks",()=>{
 const owner=read("app/api/account/vault-reset/route.js"),admin=read("app/api/admin/route.js");
 assert.match(owner,/getVerifiedSession\(req\)/);
 assert.match(owner,/sameOrigin\(req\)/);
 assert.match(owner,/recentAuthentication\(session\.claims\)/);
 assert.doesNotMatch(owner,/body\??\.(userId|user_id|email)/);
 assert.match(admin,/requireAdminSession\(req\)/);
 assert.match(admin,/action !== "vault_reset_reject" && !recentAuthentication/);
 assert.match(admin,/p_action: "unapprove"/);
 assert.doesNotMatch(admin,/lectio_account_state|lectio_vault"|lectio_vault_archive/);
});
