import test from "node:test";
import assert from "node:assert/strict";
import {detectEmailProvider,emailDomain,inboxLinkForEmail} from "../lib/email-provider.js";

test("email domain detection trims spaces, ignores case and plus addressing",()=>{
 assert.equal(emailDomain("  Person+beta@GMAIL.COM  "),"gmail.com");
 assert.equal(emailDomain("Name <user@example.com>"),"");
 assert.equal(emailDomain("not-an-email"),"");
 assert.equal(emailDomain(""),"");
 assert.equal(emailDomain(null),"");
});

test("known providers and aliases resolve to a web inbox",()=>{
 const cases=[
  ["a@gmail.com","gmail","https://mail.google.com/mail/"],
  ["a@googlemail.com","gmail","https://mail.google.com/mail/"],
  ["a@outlook.com","outlook","https://outlook.live.com/mail/"],
  ["a@outlook.es","outlook","https://outlook.live.com/mail/"],
  ["a@outlook.com.mx","outlook","https://outlook.live.com/mail/"],
  ["a@hotmail.com","outlook","https://outlook.live.com/mail/"],
  ["a@hotmail.co.uk","outlook","https://outlook.live.com/mail/"],
  ["a@live.com","outlook","https://outlook.live.com/mail/"],
  ["a@live.com.mx","outlook","https://outlook.live.com/mail/"],
  ["a@msn.com","outlook","https://outlook.live.com/mail/"],
  ["a@yahoo.com","yahoo","https://mail.yahoo.com/"],
  ["a@yahoo.es","yahoo","https://mail.yahoo.com/"],
  ["a@yahoo.com.mx","yahoo","https://mail.yahoo.com/"],
  ["a@ymail.com","yahoo","https://mail.yahoo.com/"],
  ["a@icloud.com","icloud","https://www.icloud.com/mail"],
  ["a@me.com","icloud","https://www.icloud.com/mail"],
  ["a@mac.com","icloud","https://www.icloud.com/mail"],
  ["a@proton.me","proton","https://mail.proton.me/"],
  ["a@protonmail.com","proton","https://mail.proton.me/"],
  ["a@pm.me","proton","https://mail.proton.me/"],
  ["a@zoho.com","zoho","https://mail.zoho.com/"],
  ["a@zohomail.com","zoho","https://mail.zoho.com/"],
  ["a@fastmail.com","fastmail","https://app.fastmail.com/"],
  ["a@fastmail.fm","fastmail","https://app.fastmail.com/"]
 ];
 for(const [email,id,url] of cases){
  const provider=detectEmailProvider(email);
  assert.equal(provider?.id,id,email);
  assert.equal(provider?.url,url,email);
  assert.deepEqual(inboxLinkForEmail(email),{provider:id,name:provider.name,url});
 }
});

test("uppercase domains and surrounding spaces still match known providers",()=>{
 assert.equal(detectEmailProvider("  USER@Gmail.COM ")?.id,"gmail");
 assert.equal(detectEmailProvider("user@Outlook.ES")?.id,"outlook");
 assert.equal(detectEmailProvider("user@ProtonMail.COM")?.id,"proton");
});

test("custom or unknown domains fall back without inventing a webmail URL",()=>{
 for(const email of ["ana@melior.live","ana@company.example","ana@mail.gmail.com","ana@gmail.com.evil.example","ana@notgmail.com","ana@outlook","ana@",""]){
  assert.equal(detectEmailProvider(email),null,email);
  assert.equal(inboxLinkForEmail(email),null,email);
 }
});
