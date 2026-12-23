import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {seed} from "../lib/reading.js";
import {saveHabit,markHabit,activeHabits,saveDay} from "../lib/life.js";
import {progressSections} from "../lib/progress.js";
import {workspaceTitle} from "../lib/workspace-routes.js";

const day="2026-12-23";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("a new account has nothing to list, even with reading turned on",()=>{
 for(const reading of [false,true]){
  const p=progressSections(seed(),day,{reading});
  assert.equal(p.habits,false);assert.equal(p.more,false);assert.deepEqual(p.metrics,[]);
 }
});

test("habit practice alone stays on the short view",()=>{
 let s=saveHabit(seed(),{title:"Read",minimum:"x"},day);s=markHabit(s,activeHabits(s)[0].id,"minimum",{},day);
 const p=progressSections(s,day);
 assert.equal(p.habits,true);assert.equal(p.more,false);
});

test("secondary sections appear only with records",()=>{
 const s=saveDay(seed(),{gratitude:["Sun"]},day);
 const p=progressSections(s,day);
 assert.deepEqual(p.metrics,["gratitude"]);assert.equal(p.more,true);assert.equal(p.causes,false);
});

test("reading figures need the reading section on; a written year note stays reachable",()=>{
 const s={...seed(),sessions:[{date:day,pages:5}],yearNotes:{2026:{gratitude:"Family"}}};
 assert.equal(progressSections(s,day,{reading:false}).books,false);
 assert.deepEqual(progressSections(s,day,{reading:false}).metrics,[]);
 assert.equal(progressSections(s,day,{reading:false}).year,true);
 assert.equal(progressSections(s,day,{reading:true}).books,true);
});

test("the page title matches the menu",()=>{
 assert.equal(workspaceTitle("progreso","es"),"Progreso | Melior");
 assert.ok(read("components/lectio.jsx").includes('<Heading title={t("Progreso")}'));
});
