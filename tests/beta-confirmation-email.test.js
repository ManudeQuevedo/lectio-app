import test from "node:test";
import assert from "node:assert/strict";
import {confirmationEmail} from "../lib/beta-server.js";
for(const lang of ["es","en"])test("confirmation email ("+lang+") has link, text part, main landmark and no account promise",()=>{
 const m=confirmationEmail("tok_123-abc",lang);
 const link="https://melior.live/beta#verify=tok_123-abc";
 assert.ok(m.html.includes('href="'+link+'"'));
 assert.ok(m.text.includes(link));
 assert.equal((m.html.match(/role="main"/g)||[]).length,1);
 assert.match(m.html,new RegExp('lang="'+lang+'"'));
 assert.match(m.html,lang==="es"?/no crea una cuenta/:/does not create an account/);
 assert.match(m.subject,lang==="es"?/Confirma tu correo/:/Confirm your email/);
 assert.doesNotMatch(m.html,/\$\{|undefined/);
});
import {buildRejectionEmail} from "../lib/beta-rejection-email.js";
import {betaAdminEmail} from "../lib/beta-notification.js";
test("every app-sent email shares the Melior shell",()=>{
 const mails=[confirmationEmail("t","es").html,confirmationEmail("t","en").html,
  buildRejectionEmail({email:"a@b.co",rejection_reason:"capacity",rejection_note:null,rejected_at:"2026-12-20T00:00:00.000Z",language:"en"}).html,
  betaAdminEmail("https://melior.live").html];
 for(const html of mails){
  assert.equal((html.match(/role="main"/g)||[]).length,1);
  assert.match(html,/linear-gradient\(90deg,#73bd9c/);
  assert.match(html,/melior<span/);
  assert.match(html,/Developed by Noctra Studio/);
  assert.match(html,/<title>[^<]+<\/title>/);
 }
});
import {readFileSync,readdirSync} from "node:fs";
test("latest melior_beta_reserve allows a refresh after 10 minutes, never the old 24 hours",()=>{
 const dir=new URL("../supabase/migrations/",import.meta.url);
 const files=readdirSync(dir).filter(f=>readFileSync(new URL(f,dir),"utf8").includes("function public.melior_beta_reserve")).sort();
 const latest=readFileSync(new URL(files.at(-1),dir),"utf8");
 assert.match(latest,/r\.status='pending' and r\.sent_at < now\(\)-interval '10 minutes'/);
 assert.match(latest,/n>5 then return false/);
 assert.match(latest,/revoke all on function public\.melior_beta_reserve/);
});
