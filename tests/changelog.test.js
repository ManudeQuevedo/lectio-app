import test from "node:test";
import assert from "node:assert/strict";
import {CHANGELOG,PLATFORM_LABELS,STATUS} from "../lib/changelog.js";

test("every change is dated, bilingual, says its platform and reads newest first",()=>{
 assert.deepEqual(CHANGELOG.map(d=>d.date),CHANGELOG.map(d=>d.date).slice().sort().reverse());
 for(const {date,items} of CHANGELOG){
  assert.match(date,/^\d{4}-\d{2}-\d{2}$/);assert.ok(items.length);
  for(const [platform,name,does] of items){assert.ok(PLATFORM_LABELS[platform]&&STATUS[platform],platform);assert.ok(name[0]&&name[1]&&does[0]&&does[1])}
 }
});
