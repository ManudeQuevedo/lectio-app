import test from "node:test";
import assert from "node:assert/strict";
import {defaultWellbeing,validWellbeing,scheduleFor,ageGuidance,createWellbeingReminders} from "../lib/wellbeing.js";
import {generateDataKey,isEncryptedText} from "../lib/crypto.js";
import {makeCipher} from "../lib/vault.js";
import {authenticateMagicLink} from "../lib/login-submit.js";
test("optional age guidance and schedules respect work window, meals, medication privacy",()=>{let v={...defaultWellbeing(),age:"65+",work:"seated",enabled:true,workStart:"09:00",workEnd:"11:00",interval:30,meals:["12:00"],medications:["08:00"]};assert.ok(validWellbeing(v));assert.equal(ageGuidance(v.age).steps,"6,000–8,000");let rows=scheduleFor(v,"es");assert.deepEqual(rows.map(x=>x.at_time),["09:30","10:00","10:30","12:15","08:00"]);assert.equal(rows[4].title,"Recordatorio personal");assert.equal(scheduleFor({...v,enabled:false}).length,0);assert.equal(validWellbeing({...v,workEnd:"08:00"}),false)});
test("creating reminders uses account filter and does not repeat existing records",async()=>{const cipher=makeCipher(await generateDataKey());let rows=[],v={...defaultWellbeing(),enabled:true,medications:["08:00"]};const client={from(){return {select(){return {eq(k,id){assert.equal(id,"u");return Promise.resolve({data:rows})}}},insert(next){rows.push(...next);return Promise.resolve({})}}}};assert.equal(await createWellbeingReminders(client,"u",v,"en",cipher),1);assert.equal(await createWellbeingReminders(client,"u",v,"en",cipher),0);assert.equal(rows[0].user_id,"u");assert.ok(isEncryptedText(rows[0].title));assert.equal(await cipher.decryptText(rows[0].title),"Personal reminder")});
test("magic link cannot create users and preserves redirect/CAPTCHA",async()=>{let args;await authenticateMagicLink({client:{auth:{signInWithOtp(x){args=x;return {}}}},email:" User@example.com ",siteKey:"x",token:"ok",origin:"https://melior.live"});assert.deepEqual(args,{email:"user@example.com",options:{shouldCreateUser:false,emailRedirectTo:"https://melior.live/",captchaToken:"ok"}})});
test("reminder title does not decrypt using another account key",async()=>{
 const a=makeCipher(await generateDataKey()),b=makeCipher(await generateDataKey());
 const ciphertext=await a.encryptText("private reminder");
 assert.ok(isEncryptedText(ciphertext));
 assert.ok(!ciphertext.includes("private reminder"));
 await assert.rejects(b.decryptText(ciphertext));
});
