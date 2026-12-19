import test from "node:test";
import assert from "node:assert/strict";
import {seed,validState} from "../lib/reading.js";
import {saveWorkout,saveDrink,recordSteps,weeklyActivity,drinksToday,setWake,coffeeDelay,stepDetector,validActivity} from "../lib/activity.js";
import {exerciseSuggestions,MUSCLES} from "../lib/muscles.js";
test("activity persists independently and aggregates week/day",()=>{
 const original=seed(),d="2026-12-19";
 let s=saveWorkout(original,{date:d,minutes:15,exercises:["Walk"]});
 s=saveDrink(s,{date:d,time:"08:45",type:"coffee",ml:200});
 s=saveDrink(s,{date:d,time:"07:00",type:"water",ml:250});
 s=recordSteps(s,d,100);s=recordSteps(s,d,10,true);s=setWake(s,d,"07:00");
 assert.ok(validState(s));assert.equal(original.activity,undefined);assert.equal(weeklyActivity(s,d).minutes,15);assert.equal(weeklyActivity(s,d).steps[5],110);assert.equal(drinksToday(s,d).water,250);assert.equal(drinksToday(s,d).ml,450);assert.deepEqual(coffeeDelay(s,d),{start:"08:30",end:"09:00",nextDay:false,elapsed:105});assert.equal(validActivity({...s,activity:{...s.activity,steps:[{date:d,count:-1,source:"manual"}]}}),false);
});
test("sensor ignores stationary samples and recognizes repeated peaks",()=>{const d=stepDetector();let total=0;for(let i=0;i<100;i++)total+=d(0,0,9.8,i*20);assert.equal(total,0);for(let i=0;i<7;i++){total+=d(0,0,13,3000+i*500);total+=d(0,0,8,3100+i*500)}assert.ok(total>=3)});
test("all anatomy regions have equipment and time choices",()=>{for(const id of Object.keys(MUSCLES)){assert.equal(exerciseSuggestions(id,"body",15).length,1);assert.equal(exerciseSuggestions(id,"weights",60).length,2)}});
