import test from "node:test";
import assert from "node:assert/strict";
import {validState} from "../lib/reading.js";
import {recordSteps,saveWorkout} from "../lib/activity.js";
import {saveHabit} from "../lib/life.js";
import {moduleOn} from "../lib/modules.js";
import {fitnessOf,validFitness,setupFitness,saveDailyLog,saveBody,clearFitness,weekInputs,weightTrend,loggedDays,weightDirection,bodyMassIndex,commitmentOf,saveFitnessCommitment,stopFitnessCommitment,syncCommitment,keptDays,reviewOf,lastAdjustment,saveFitnessReview,measureChanges,fromStored,toStored,TRACKABLE} from "../lib/fitness.js";

const base={version:1,books:[],entries:[],sessions:[],goal:10,yearGoal:12};
const on=(extra={})=>setupFitness(base,{tracking:TRACKABLE,...extra},"2026-12-21");

test("older snapshots stay valid and nothing is kept without consent",()=>{
 assert.ok(validState(base));
 assert.throws(()=>saveDailyLog(base,"2026-12-21",{calories:2000}),/Consent/);
 assert.equal(on().life.fitness.consent,"2026-12-21");
 assert.ok(validState(on()));
});

test("a missing value is not a zero",()=>{
 let s=saveDailyLog(on(),"2026-12-21",{protein_g:120,calories:""});
 assert.deepEqual(s.life.fitness.daily_logs,{"2026-12-21":{protein_g:120}});
 s=saveDailyLog(s,"2026-12-22",{protein_g:0});
 const [calories,protein]=weekInputs(s,"2026-12-23");
 assert.equal(calories.average,null);assert.equal(calories.logged,0);
 assert.deepEqual(protein.values.slice(0,3),[120,0,null]);assert.equal(protein.average,60);
 s=saveDailyLog(s,"2026-12-22",{protein_g:""});
 assert.deepEqual(Object.keys(s.life.fitness.daily_logs),["2026-12-21"]);
});

test("the daily log sits inside life, next to habits",()=>{
 let s=saveHabit(on({goal:"lose_fat",targets:{training_sessions_per_week:3}}),{title:"Read",minimum:"One page"},"2026-12-21");
 s=saveDailyLog(s,"2026-12-21",{calories:2100,trained:false,notes:"  ok  "});
 assert.equal(s.life.habits.length,1);assert.equal(s.life.fitness.goal,"lose_fat");
 assert.deepEqual(s.life.fitness.daily_logs["2026-12-21"],{calories:2100,trained:false,notes:"ok"});
 assert.ok(validState(s));
});

test("Movement wins over the daily log, which covers the rest",()=>{
 let s=saveDailyLog(on({targets:{training_sessions_per_week:3}}),"2026-12-21",{trained:true});
 s=saveDailyLog(s,"2026-12-22",{trained:false});
 s=saveWorkout(s,{id:"w",date:"2026-12-22",minutes:30,exercises:["Squat"]});
 s=saveDailyLog(s,"2026-12-23",{steps:4000});
 assert.equal(s.activity.steps[0].count,4000);
 s=recordSteps(s,"2026-12-23",5000);
 const rows=Object.fromEntries(weekInputs(s,"2026-12-24").map(r=>[r.key,r]));
 assert.equal(rows.training.total,2);assert.equal(rows.training.target,3);
 assert.equal(rows.steps.average,5000);assert.equal(rows.steps.values[0],null);
});

test("weight compares weeks only with three weigh-ins on each side",()=>{
 let s=on();
 for(const [d,kg] of [["14",81],["15",81],["16",81],["21",80],["22",80]])s=saveBody(s,"2026-12-"+d,{weight:kg});
 assert.equal(weightTrend(s,"2026-12-23").change,null);
 s=saveBody(s,"2026-12-23",{weight:80});
 const t=weightTrend(s,"2026-12-23");
 assert.equal(t.change,-1);assert.equal(t.weeks.length,8);assert.equal(t.weeks[0].average,null);
});

test("measures show the latest and the previous reading",()=>{
 let s=saveBody(on(),"2026-12-01",{waist:90});
 s=saveBody(s,"2026-12-21",{waist:88,arm:33});
 const [waist,arm]=measureChanges(s,"2026-12-23");
 assert.deepEqual([waist.latest.value,waist.previous.value,arm.previous],[88,90,null]);
});

test("imperial input is stored metric and reads back the same",()=>{
 const s=saveBody(on({units:"imperial"}),"2026-12-21",{weight:toStored("weight","180.5","imperial")});
 assert.equal(fromStored("weight",s.life.fitness.body_metrics[0].weight,"imperial"),180.5);
});

test("invalid data is rejected, also inside a backup",()=>{
 assert.throws(()=>saveDailyLog(on(),"2026-12-21",{sleep_hours:30}));
 assert.throws(()=>saveDailyLog(on(),"2026-12-21",{calories:"abc"}));
 assert.equal(validFitness({daily_logs:{"2026-02-30":{}}}),false);
 assert.equal(validState({...base,life:{fitness:{body_metrics:[{date:"2026-12-21",weight:-1}]}}}),false);
});

test("deleting keeps Movement, and logged data keeps Wellbeing visible",()=>{
 let s=saveDailyLog(recordSteps(on(),"2026-12-21",100),"2026-12-21",{calories:2000});
 assert.equal(moduleOn({...s,activity:undefined},"wellbeing"),true);
 s=clearFitness(s);
 assert.deepEqual(fitnessOf(s).daily_logs,{});assert.equal(s.life.fitness.consent,"");assert.equal(s.activity.steps.length,1);
});

test("changing goal and targets keeps the history",()=>{
 let s=saveDailyLog(on({goal:"lose_fat",targets:{calories:2000}}),"2026-12-21",{calories:2100});
 s=saveBody(s,"2026-12-21",{weight:80});
 const again=setupFitness(s,{tracking:["weight"],goal:"build_muscle",targets:{protein_g:150}});
 assert.deepEqual(again.life.fitness.daily_logs,s.life.fitness.daily_logs);
 assert.deepEqual(again.life.fitness.body_metrics,s.life.fitness.body_metrics);
 assert.deepEqual(again.life.fitness.targets,{protein_g:150});
});

test("any record marks its day, and only those",()=>{
 let s=saveDailyLog(on(),"2026-12-21",{calories:1800});
 s=saveWorkout(s,{id:"w",date:"2026-12-23",minutes:20,exercises:["Walk"]});
 assert.deepEqual(loggedDays(s,"2026-12-24"),[true,false,true,false,false,false,false]);
});

test("the weight direction follows the chosen goal without grading it",()=>{
 assert.equal(weightDirection("lose_fat",-0.4),"toward");
 assert.equal(weightDirection("build_muscle",-0.4),"away");
 assert.equal(weightDirection("lose_fat",0),"steady");
 assert.equal(weightDirection("maintain",0.3),"toward");
 assert.equal(weightDirection("",1),null);
 assert.equal(weightDirection("lose_fat",null),null);
});

test("body mass index uses the latest weigh-in and the WHO bands",()=>{
 let s=saveBody(on({height_cm:175}),"2026-12-21",{weight:82.4});
 assert.deepEqual(bodyMassIndex(s,"2026-12-23"),{value:26.9,date:"2026-12-21",band:"above"});
 for(const [weight,band] of [[56,"low"],[56.7,"balanced"],[76.2,"balanced"],[76.6,"above"],[91.9,"high"],[107.2,"higher"]])
  assert.equal(bodyMassIndex(saveBody(s,"2026-12-22",{weight}),"2026-12-23").band,band);
 assert.equal(bodyMassIndex(setupFitness(s,{tracking:["weight"]}),"2026-12-23").value,26.9);
 assert.equal(bodyMassIndex(setupFitness(s,{tracking:["weight"],height_cm:""}),"2026-12-23"),null);
 assert.equal(bodyMassIndex(on(),"2026-12-23"),null);
 assert.throws(()=>on({height_cm:20}));
});

const commit=()=>saveFitnessCommitment(on(),{title:"Go to the gym",cue:"After I get up",minimum:"10 minutes"},"2026-12-21");

test("a commitment is a real habit that logged training keeps",()=>{
 let s=commit();
 const habit=commitmentOf(s);
 assert.equal(habit.cue,"After I get up");assert.equal(s.life.habits.length,1);assert.ok(validState(s));
 s=saveDailyLog(s,"2026-12-21",{trained:false});
 assert.equal(keptDays(s,"2026-12-23"),0);
 s=saveDailyLog(s,"2026-12-22",{trained:true});
 s=syncCommitment(saveWorkout(s,{id:"w",date:"2026-12-23",minutes:20,exercises:["Walk"]}),"2026-12-23");
 assert.equal(keptDays(s,"2026-12-23"),2);
 // A day before the habit existed is left alone instead of failing the save.
 assert.doesNotThrow(()=>saveDailyLog(s,"2026-12-20",{trained:true}));
 const stopped=stopFitnessCommitment(s);
 assert.equal(commitmentOf(stopped),null);assert.equal(stopped.life.habits.length,1);
 assert.equal(commitmentOf(saveFitnessCommitment(stopped,{habitId:habit.id})).id,habit.id);
 assert.equal(clearFitness(s).life.habits.length,1);
});

test("the weekly review keeps one entry per week and carries the adjustment forward",()=>{
 let s=saveFitnessReview(commit(),{blocker:"Work",adjustment:"Pack the bag the night before"},"2026-12-23");
 s=saveFitnessReview(s,{blocker:"Late",adjustment:"Pack the bag"},"2026-12-27");
 assert.deepEqual(s.life.fitness.reviews,[{week:"2026-12-21",blocker:"Late",adjustment:"Pack the bag"}]);
 assert.equal(reviewOf(s,"2026-12-21").blocker,"Late");
 assert.equal(lastAdjustment(s,"2026-12-23"),"");
 assert.equal(lastAdjustment(s,"2026-12-29"),"Pack the bag");
 assert.deepEqual(saveFitnessReview(s,{},"2026-12-23").life.fitness.reviews,[]);
});
