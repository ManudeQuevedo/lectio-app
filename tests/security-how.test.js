import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SECURITY_STEPS,SECURITY_LIMITS} from "../lib/security-how.js";
import {PASSPHRASE_ITERATIONS,validPassphrase} from "../lib/crypto.js";

const pair=x=>Array.isArray(x)&&x.length===2&&x.every(t=>typeof t==="string"&&t.trim());

test("every step, tip and limit reads in both languages",()=>{
 for(const step of SECURITY_STEPS){
  assert.ok(pair(step.title)&&pair(step.body));
  assert.ok(step.tips.length&&step.tips.every(([term,text])=>pair(term)&&pair(text)));
 }
 assert.ok(SECURITY_LIMITS.every(pair));
});

test("the numbers on the landing match the encryption code",()=>{
 const copy=JSON.stringify(SECURITY_STEPS);
 assert.equal(PASSPHRASE_ITERATIONS,600000);
 assert.match(copy,/600,000/);
 assert.equal(validPassphrase("x".repeat(15)),false);
 assert.equal(validPassphrase("x".repeat(16)),true);
 const crypto=readFileSync(new URL("../lib/crypto.js",import.meta.url),"utf8");
 assert.match(crypto,/AES-GCM",length:256/);
 assert.match(crypto,/name:"PBKDF2",hash:"SHA-256"/);
});

test("the landing keeps only the promise and a link; the Security page explains it",()=>{
 const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
 assert.doesNotMatch(read("components/landing.jsx"),/SecurityHow/);
 assert.match(read("components/landing.jsx"),/href=\{"\/"\+language\+"\/security"\}/);
 assert.match(read("components/legal-page.jsx"),/kind==="security"&&[^]*<SecurityHow/);
});
