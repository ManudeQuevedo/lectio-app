import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {betaRequestCopy} from "../lib/beta-request-copy.js";

const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("beta request copy explains the two-step confirmation flow in English and Spanish",()=>{
 const en=betaRequestCopy("en"),es=betaRequestCopy("es");
 for(const copy of [en,es]){
  assert.match(copy.formSupport,/two steps|dos pasos/);
  assert.match(copy.formSupport,/confirm/i);
  assert.match(copy.requested,/confirm/i);
  assert.match(copy.requested,/spam|correo no deseado/i);
  assert.match(copy.requestedInbox,/inbox|bandeja de entrada/i);
 }
 assert.match(en.formSupport,/complete only after that confirmation/);
 assert.match(en.requested,/complete only after you confirm/);
 assert.match(en.requested,/If eligible/);
 assert.match(es.formSupport,/se completa solo después de esa confirmación/);
 assert.match(es.requested,/se completa solo después de confirmar/);
 assert.match(es.requested,/Si corresponde/);
 assert.equal(en.openInbox("Gmail"),"Open Gmail");
 assert.equal(es.openInbox("Gmail"),"Abrir Gmail");
 assert.notEqual(en.requested,es.requested);
});

test("beta page uses the shared copy, stores the submitted email and opens a known inbox safely",()=>{
 const page=read("components/beta-request.jsx");
 assert.match(page,/betaRequestCopy/);
 assert.match(page,/inboxLinkForEmail\(submittedEmail\)/);
 assert.match(page,/setSubmittedEmail\(email\)/);
 assert.match(page,/copy\.formSupport/);
 assert.match(page,/copy\.requested/);
 assert.match(page,/copy\.requestedInbox/);
 assert.match(page,/target="_blank"/);
 assert.match(page,/rel="noopener noreferrer"/);
 assert.match(page,/copy\.openInbox\(inbox\.name\)/);
 assert.doesNotMatch(page,/If eligible, you’ll receive a verification link/);
});
