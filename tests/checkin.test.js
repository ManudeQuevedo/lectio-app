import test from "node:test";
import assert from "node:assert/strict";
import {MOODS,ACTIONS,actionsFor,addMood,acceptMoods,clearMoods,moodsOf,suggestsSupport} from "../lib/checkin.js";
import {seed,validState} from "../lib/reading.js";

test("every mood has one action and a different alternative, day and night",()=>{
 for(const mood of Object.keys(MOODS))for(const hour of [10,23]){
  const [a,b]=actionsFor(mood,hour);
  assert.ok(ACTIONS[a]&&ACTIONS[b]&&a!==b,mood+hour);
 }
});
test("at night an angry person is not sent out to walk",()=>{
 assert.equal(actionsFor("angry",10)[0],"walk");
 assert.equal(actionsFor("angry",23)[0],"breathe");
});
test("nothing is saved without consent",()=>{
 const s=seed();
 assert.equal(addMood(s,{mood:"sad",time:"10:00"}),s);
});
test("history is valid, updates the same entry and is deleted with consent",()=>{
 let s=acceptMoods(seed(),"2026-12-24");
 s=addMood(s,{id:"a",mood:"sad",date:"2026-12-24",time:"10:00"});
 s=addMood(s,{id:"a",mood:"sad",date:"2026-12-24",time:"10:00",after:"better"});
 assert.equal(moodsOf(s).entries.length,1);
 assert.ok(validState(s));
 assert.deepEqual(clearMoods(s).moods,{consent:"",entries:[]});
 assert.throws(()=>addMood(s,{mood:"ecstatic",time:"10:00"}));
 assert.equal(validState({...s,moods:{consent:"x",entries:[]}}),false);
});
test("an old backup without moods stays valid",()=>assert.ok(validState(seed())));
test("support is suggested after five hard days in two weeks, not after good ones",()=>{
 let s=acceptMoods(seed(),"2026-12-01");
 for(let i=10;i<14;i++)s=addMood(s,{mood:"anxious",date:"2026-12-"+i,time:"10:00"});
 s=addMood(s,{mood:"good",date:"2026-12-14",time:"10:00"});
 assert.equal(suggestsSupport(s,"2026-12-14"),false);
 s=addMood(s,{mood:"sad",date:"2026-12-15",time:"10:00"});
 assert.equal(suggestsSupport(s,"2026-12-15"),true);
});
