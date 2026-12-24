import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {CHANGELOG,PLATFORM_LABELS,STATUS} from "../lib/changelog.js";

test("every change is dated, bilingual, says its platform and reads newest first",()=>{
 assert.deepEqual(CHANGELOG.map(d=>d.date),CHANGELOG.map(d=>d.date).slice().sort().reverse());
 for(const {date,items} of CHANGELOG){
  assert.match(date,/^\d{4}-\d{2}-\d{2}$/);assert.ok(items.length);
  for(const [platform,name,does] of items){assert.ok(PLATFORM_LABELS[platform]&&STATUS[platform],platform);assert.ok(name[0]&&name[1]&&does[0]&&does[1])}
 }
});

test("the changes have their own page, linked from the footer and off the landing",()=>{
 const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
 assert.match(read("app/[locale]/[kind]/page.jsx"),/kind==="changes"\)return <ChangesPage\/>/);
 assert.match(read("components/launch-nav.jsx"),/base\+"\/changes"/);
 assert.doesNotMatch(read("components/landing.jsx"),/Changelog/);
});

test("no link points to the old landing section",()=>{
 assert.doesNotMatch(readFileSync(new URL("../components/landing.jsx",import.meta.url),"utf8"),/#changes/);
});
