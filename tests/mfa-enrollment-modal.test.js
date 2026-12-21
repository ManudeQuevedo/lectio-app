import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("both enrollment flows use one dialog, without inline QR in the account or login card",()=>{
 for(const file of ["components/admin-entry.jsx","components/account-settings.jsx"]){
  const source=read(file);
  assert.match(source,/<MfaEnrollmentDialog\b/);
  assert.doesNotMatch(source,/<img[^>]*qr_code/);
  assert.match(source,/client\.auth\.mfa\.challengeAndVerify/);
  assert.match(source,/onCancel=\{\(\)=>run\(async\(\)=>\{const \{error\}=await client\.auth\.mfa\.unenroll/);
 }
});
test("dialog contains QR followed by a six-digit code and blocks cancellation during requests",()=>{
 const source=read("components/mfa-enrollment-dialog.jsx"),modal=read("components/ui/modal.jsx");
 assert.match(source,/<Modal open=\{Boolean\(factor\)\}/);
 assert.ok(source.indexOf('className="mfa-enrollment-qr"')<source.indexOf('name="code"'));
 assert.match(source,/pattern="\[0-9\]\{6\}"/);
 assert.match(source,/autoComplete="one-time-code"/);
 assert.match(source,/if\(!busy&&validTotp\(code\)\)onVerify\(code\)/);
 assert.match(source,/closeDisabled=\{busy\}/);
 assert.match(modal,/onCancel=\{e=>\{e.preventDefault\(\);e.stopPropagation\(\);if\(active&&!closeDisabled\)/);
});
test("QR enrollment stays viewport-bound with internal vertical overflow and a centered mobile modal",()=>{
 const css=read("app/globals.css");
 assert.match(css,/body:has\(\.mfa-enrollment-modal\[open\]\)\{overflow:hidden\}/);
 assert.match(css,/\.lectio-modal\.mfa-enrollment-modal\{\s*inset:0;margin:auto;width:min\(420px,calc\(100% - 24px\)\)/);
 assert.match(css,/max-height:calc\(100dvh - 24px\)/);
 assert.match(css,/\.mfa-enrollment-qr\{[^}]*max-width:100%;aspect-ratio:1/);
 assert.match(css,/\.mfa-enrollment-key\{[^}]*overflow-wrap:anywhere/);
 assert.match(css,/\.mfa-enrollment-modal \.mfa-enrollment-body\{[^}]*overflow-x:hidden/);
});
