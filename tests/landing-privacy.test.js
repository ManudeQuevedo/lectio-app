import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {publicMetadata,productSchema} from "../lib/seo.js";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("privacy section reflects implemented vault and optional account MFA in both languages",()=>{
 const ui=read("components/landing.jsx");
 assert.match(ui,/id="security"[^>]*aria-labelledby="security-title"/);
 assert.match(ui,/Your inner life belongs to you/);
 assert.match(ui,/Tu mundo interior te pertenece/);
 assert.match(ui,/encrypted on your device before it is saved to the cloud/);
 assert.match(ui,/Añade un segundo factor/);
 assert.match(ui,/older backups may still contain unencrypted copies/);
 assert.match(ui,/If you lose both, we cannot decrypt/);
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
