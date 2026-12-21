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
