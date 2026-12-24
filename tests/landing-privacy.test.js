import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {publicMetadata,productSchema} from "../lib/seo.js";
import {legal} from "../lib/legal-copy.js";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("privacy section reflects implemented vault and optional account MFA in both languages",()=>{
 const ui=read("components/landing.jsx");
 assert.match(ui,/id="security"[^>]*aria-labelledby="security-title"/);
 assert.match(ui,/Not even we can read it/);
 assert.match(ui,/Ni nosotros podemos leerlo/);
 assert.match(ui,/href=\{"\/"\+language\+"\/security"\}/);
 const security=lang=>legal.security[lang].sections.map(section=>section.join(" ")).join(" ");
 assert.match(security("en"),/encrypted on your device before it is saved to the cloud/);
 assert.match(security("es"),/Añade un segundo factor/);
 assert.match(security("en"),/Copies made before encryption may still be readable/);
 assert.match(security("es"),/no se pueden recuperar/);
 for(const lang of ["en","es"]){
  const body=legal.privacy[lang].sections.map(section=>section.join(" ")).join(" ");
  assert.match(body,lang==="en"?/we cannot encrypt them for you/:/no podemos cifrarlos por ti/);
  assert.match(body,lang==="en"?/Database backups/:/respaldos de la base de datos/);
 }
 // Landing, FAQ, Security and the notice give the same cut-off for readable older copies.
 assert.match(security("en"),/accounts created before December 22, 2026/);
 assert.match(security("es"),/cuentas creadas antes del 22 de diciembre de 2026/);
 for(const lang of ["en","es"])assert.match(legal.privacy[lang].sections.flat().join(" "),lang==="en"?/before December 22, 2026/:/antes del 22 de diciembre de 2026/);
 assert.match(read("lib/landing-faq.js"),/December 22, 2026[^]*22 de diciembre de 2026/);
 assert.match(read("lib/landing-faq.js"),/If you lose both, we cannot decrypt/);
 assert.match(read("components/launch-nav.jsx"),/\["security",s\("Privacy & security","Privacidad y seguridad"\)\]/);
});
test("reminder privacy explains encrypted titles, migration and operational metadata",()=>{
 const en=legal.security.en.sections.flat().join(" "),es=legal.security.es.sections.flat().join(" ");
 assert.match(en,/The app encrypts reminder titles on your device/);
 assert.match(es,/La app cifra los títulos de tus recordatorios en tu dispositivo/);
 assert.match(en,/updated notification system is designed to use generic messages/);
 assert.match(en,/Scheduling information and delivery details remain available/);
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
 // The care limit and the therapy invitation show on the landing, in the help dialog and in the app.
 for(const file of ["landing","launch-nav","vent","account-settings"])assert.match(read("components/"+file+".jsx"),/CARE_THERAPY\)/,file);
 const numbers=HELP_LINES.map(c=>c.lines.map(l=>l.label));
 assert.deepEqual(numbers,[["911","800 911 2000"],["911","988","1-800-662-4357"],["911","988","ccsa.ca"]]);
});
