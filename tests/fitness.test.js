import test from "node:test";
import assert from "node:assert/strict";
import {validState} from "../lib/reading.js";
import {recordSteps,saveWorkout} from "../lib/activity.js";
import {moduleOn} from "../lib/modules.js";
import {fitnessOf,validFitness,setupFitness,saveFitnessDay,saveBody,clearFitness,weekInputs,weightTrend,measureChanges,fromStored,toStored,TRACKABLE} from "../lib/fitness.js";

const base={version:1,books:[],entries:[],sessions:[],goal:10,yearGoal:12};
const on=(extra={})=>setupFitness(base,{tracking:TRACKABLE,...extra},"2026-12-21");

test("older snapshots stay valid and nothing is kept without consent",()=>{
 assert.ok(validState(base));
 assert.throws(()=>saveFitnessDay(base,"2026-12-21",{kcal:2000}),/Consent/);
 assert.equal(on().fitness.consent,"2026-12-21");
 assert.ok(validState(on()));
});

test("a missing value is not a zero",()=>{
 let s=saveFitnessDay(on(),"2026-12-21",{protein:120,kcal:""});
 assert.deepEqual(s.fitness.days,[{date:"2026-12-21",protein:120}]);
 s=saveFitnessDay(s,"2026-12-22",{protein:0});
 const [kcal,protein]=weekInputs(s,"2026-12-23");
 assert.equal(kcal.average,null);assert.equal(kcal.logged,0);
 assert.deepEqual(protein.values.slice(0,3),[120,0,null]);assert.equal(protein.average,60);
 s=saveFitnessDay(s,"2026-12-22",{protein:""});
 assert.equal(s.fitness.days.length,1);
});

test("training and steps come from Movement, without copies",()=>{
 let s=saveWorkout(on(),{id:"w",date:"2026-12-22",minutes:30,exercises:["Squat"]});
 s=recordSteps(s,"2026-12-23",5000);
 const rows=Object.fromEntries(weekInputs(s,"2026-12-24").map(r=>[r.key,r]));
 assert.equal(rows.training.logged,1);assert.equal(rows.training.values[1],30);
 assert.equal(rows.steps.average,5000);assert.equal(rows.steps.values[0],null);
 assert.deepEqual(s.fitness.days,[]);
});

test("weight compares weeks only with three weigh-ins on each side",()=>{
 let s=on();
 for(const [d,kg] of [["14",81],["15",81],["16",81],["21",80],["22",80]])s=saveBody(s,"2026-12-"+d,{weightKg:kg});
 assert.equal(weightTrend(s,"2026-12-23").change,null);
 s=saveBody(s,"2026-12-23",{weightKg:80});
 const t=weightTrend(s,"2026-12-23");
 assert.equal(t.change,-1);assert.equal(t.weeks.length,8);assert.equal(t.weeks[0].average,null);
});

test("measures show the latest and the previous reading",()=>{
 let s=saveBody(on(),"2026-12-01",{waistCm:90});
 s=saveBody(s,"2026-12-21",{waistCm:88,armCm:33});
 const [waist,arm]=measureChanges(s,"2026-12-23");
 assert.deepEqual([waist.latest.value,waist.previous.value,arm.previous],[88,90,null]);
});

test("imperial input is stored metric and reads back the same",()=>{
 const s=saveBody(on({units:"imperial"}),"2026-12-21",{weightKg:toStored("weightKg","180.5","imperial")});
 assert.equal(fromStored("weightKg",s.fitness.body[0].weightKg,"imperial"),180.5);
});

test("invalid data is rejected, also inside a backup",()=>{
 assert.throws(()=>saveFitnessDay(on(),"2026-12-21",{sleepH:30}));
 assert.throws(()=>saveFitnessDay(on(),"2026-12-21",{kcal:"abc"}));
 assert.equal(validFitness({days:[{date:"2026-02-30"}]}),false);
 assert.equal(validState({...base,fitness:{body:[{date:"2026-12-21",weightKg:-1}]}}),false);
});

test("deleting keeps Movement, and logged data keeps Wellbeing visible",()=>{
 let s=saveFitnessDay(recordSteps(on(),"2026-12-21",100),"2026-12-21",{kcal:2000});
 assert.equal(moduleOn({...s,activity:undefined},"wellbeing"),true);
 s=clearFitness(s);
 assert.deepEqual(fitnessOf(s).days,[]);assert.equal(s.fitness.consent,"");assert.equal(s.activity.steps.length,1);
});
