import test from "node:test";
import assert from "node:assert/strict";
import {STARTERS,STARTER_PLANS,starterHabits,habitFromStarter} from "../lib/habit-starters.js";
import {PLANS,GOALS} from "../lib/onboarding.js";
import {saveHabit,activeHabits,validLife} from "../lib/life.js";
import {IDENTITIES,VIRTUES} from "../lib/life.js";
test("every onboarding plan has exactly three complete starter habits in both languages",()=>{
 assert.deepEqual([...STARTER_PLANS].sort(),[...GOALS].sort());
 for(const plan of Object.keys(PLANS)){
  const list=starterHabits(plan);assert.equal(list.length,3);
  assert.equal(new Set(list.map(x=>x.id)).size,3);
  for(const st of list)for(const lang of ["en","es"]){
   const v=habitFromStarter(st,lang);
   assert.ok(IDENTITIES.includes(v.identity));assert.ok(v.virtue===""||VIRTUES.includes(v.virtue));
   for(const k of ["title","identityText","cue","minimum","target"])assert.ok(v[k]&&v[k].length<=200,plan+" "+st.id+" "+k);
  }
 }
});
test("a starter habit is accepted by saveHabit, and the three-habit limit still applies",()=>{
 let s={version:1};
 for(const st of starterHabits("consistency"))s=saveHabit(s,habitFromStarter(st,"es"),"2026-12-22");
 assert.equal(activeHabits(s).length,3);
 assert.throws(()=>saveHabit(s,habitFromStarter(starterHabits("learning")[0],"en"),"2026-12-22"));
});
test("starters never assume a partner or children",()=>{
 const text=JSON.stringify(STARTERS).toLowerCase();
 for(const w of ["partner","spouse","husband","wife","children","kids","pareja","esposo","esposa","hijos"])assert.equal(text.includes(w),false,w);
});
