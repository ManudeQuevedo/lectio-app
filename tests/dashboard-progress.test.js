import test from "node:test";
import assert from "node:assert/strict";
import {dashboardProgress} from "../lib/dashboard-progress.js";
const date="2026-12-19";
test("rolling week counts actual recorded activity and compares equal prior interval",()=>{
 const state={sessions:[{date:"2026-12-19",pages:20},{date:"2026-12-13",pages:10},{date:"2026-12-12",pages:50},{date:"2026-12-20",pages:999}],entries:[{date}],reviews:[{date}],life:{logs:[{date,status:"minimum",returned:true},{date,status:"target"},{date,status:"missed"},{date,status:"rest"},{date:"2026-12-12",status:"missed"}],sources:[{date}],sourceReviews:[{date}],days:[{date,gratitude:["one","two"]}]}};
 const m=dashboardProgress(state,date,7);
 assert.equal(m.start,"2026-12-13");
 assert.equal(m.previousStart,"2026-12-06");
 assert.deepEqual(m.total,{reading:30,habits:2,setbacks:1,learning:4,gratitude:1,returns:1});
 assert.equal(m.delta.reading,-20);
 assert.equal(m.delta.setbacks,0);
 assert.equal(m.buckets.length,7);
 assert.equal(m.buckets.at(-1).reading,20);
});
test("month and semester use contiguous, nonoverlapping buckets and legacy empty data",()=>{
 for(const [period,length] of [[30,6],[180,6]]){
  const m=dashboardProgress({sessions:[],entries:[]},date,period);
  assert.equal(m.buckets.length,length);
  assert.equal(m.buckets[0].start,m.start);
  assert.equal(m.buckets.at(-1).end,date);
  assert.equal(m.total.setbacks,0);
  assert.equal(m.delta.habits,0);
  assert.equal((Date.parse(m.end)-Date.parse(m.start))/86400000+1,period);
 }
 assert.throws(()=>dashboardProgress({},date,99),RangeError);
});
test("dashboard keeps interactive editors in modals and fixed Melior identity",async()=>{
 const {readFileSync}=await import("node:fs");
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const life=read("components/life.jsx"),today=life.slice(life.indexOf("export function TodayLife"),life.indexOf("function HabitEditor"));
 assert.ok(!today.includes("<DashboardProgress"));
 assert.ok(today.includes("md:grid-cols-3")||today.includes("dashboard-practice"));
 assert.ok(today.includes("<Modal open={edit}"));
 assert.ok(life.includes("<Modal open={open===k}"));
 assert.ok(life.includes("<Modal open={reset}"));
 assert.ok(read("components/personal.jsx").includes("<Modal open={Boolean(kind)}"));
 const app=read("components/lectio.jsx");
 assert.ok(app.includes("Melior /"));
 assert.ok(!app.includes("workspaceName"));
});

test("Today cards share responsive rows and values actions fill their card",async()=>{
 const {readFileSync}=await import("node:fs");
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const life=read("components/life.jsx"),today=life.slice(life.indexOf("export function TodayLife"),life.indexOf("function HabitEditor"));
 assert.ok(today.includes("dashboard-practice")||today.includes("Today's practice"));
 assert.ok(today.indexOf("One thing today")<today.indexOf("dashboard-practice"));
 assert.ok(today.indexOf("dashboard-practice")<today.indexOf("Continue learning"));
 assert.ok(today.indexOf("Continue learning")<today.lastIndexOf("personalActions"));
 const personal=read("components/personal.jsx"),values=personal.slice(personal.indexOf("export function PersonalToday"),personal.indexOf("export function PersonalJournal"));
 assert.ok(values.includes("grid-rows-[auto_1fr]"));
 assert.ok(values.includes("grid auto-rows-fr gap-2"));
 assert.ok(values.includes("min-h-12 w-full"));
});
