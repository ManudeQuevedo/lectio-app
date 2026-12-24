import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {publicMetadata,productSchema} from "../lib/seo.js";
import {legal} from "../lib/legal-copy.js";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("privacy section reflects implemented vault and optional account MFA in both languages",()=>{
 const ui=read("components/landing.jsx");
 assert.match(ui,/id="security"[^>]*aria-labelledby="security-title"/);
 assert.match(ui,/Your inner life belongs to you/);
 assert.match(ui,/Tu mundo interior te pertenece/);
 assert.match(ui,/encrypted on your device before it is saved to the cloud/);
 assert.match(ui,/Añade un segundo factor/);
 assert.match(ui,/Copies made before encryption may still be readable/);
 for(const lang of ["en","es"]){
  const body=legal.privacy[lang].sections.map(section=>section.join(" ")).join(" ");
  assert.match(body,lang==="en"?/we cannot encrypt them for you/:/no podemos cifrarlos por ti/);
  assert.match(body,lang==="en"?/Database backups/:/respaldos de la base de datos/);
 }
 assert.match(read("lib/landing-faq.js"),/If you lose both, we cannot decrypt/);
 assert.match(ui,/href=\{"\/"\+language\+"\/privacy"\}/);
 assert.match(read("components/launch-nav.jsx"),/\["security",s\("Privacy & security","Privacidad y seguridad"\)\]/);
});
test("reminder privacy explains encrypted titles, migration and operational metadata",()=>{
 const ui=read("components/landing.jsx");
 assert.match(ui,/The app encrypts reminder titles on your device/);
 assert.match(ui,/La app cifra los títulos de tus recordatorios en tu dispositivo/);
 assert.match(ui,/updated notification system is designed to use generic messages/);
 assert.match(ui,/Scheduling information and delivery details remain available/);
});
test("bilingual metadata and product schema describe the vault consistently",()=>{
 for(const lang of ["en","es"]){
  const desc=publicMetadata(lang).description;
  assert.match(desc,lang==="en"?/encrypted vault/:/bóveda cifrada/);
  assert.equal(productSchema(lang)["@graph"].find(x=>x["@type"]==="WebApplication").description,desc);
 }
});

test("the landing says Melior is no substitute for care, and the footer lists free help lines",async()=>{
 const {readFileSync}=await import("node:fs");
 const {HELP_LINES}=await import("../lib/help-lines.js");
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(read("components/landing.jsx"),/Melior no sustituye a un psicólogo ni a un psiquiatra\./);
 assert.match(read("components/launch-nav.jsx"),/HELP_LINES\.map/);
 const numbers=HELP_LINES.map(c=>c.lines.map(l=>l.label));
 assert.deepEqual(numbers,[["911","800 911 2000"],["911","988","1-800-662-4357"],["911","988","ccsa.ca"]]);
});
