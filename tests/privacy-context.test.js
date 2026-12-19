import test from "node:test";
import assert from "node:assert/strict";
import {readConsent,saveConsent,readOptionalPreference,writeOptionalPreference} from "../lib/cookie-consent.js";
import {contextFor,validLifeContext,checkInGuidance,contextActions} from "../lib/life-context.js";
import {identitySections,saveIdentityPrinciples,personalOf,validPersonal} from "../lib/personal.js";
import {EXERCISES,catalogResults,validCustomExercises} from "../lib/exercise-catalog.js";
import {POSES} from "../lib/exercise-poses.js";
import {seed,validState} from "../lib/reading.js";
test("optional storage requires opt-in and revocation keeps session",()=>{
 const map=new Map([["session","secret"]]);const storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 assert.equal(readConsent(storage),null);assert.equal(writeOptionalPreference("melior-density","compact",storage),false);
 saveConsent(true,storage);assert.equal(writeOptionalPreference("melior-density","compact",storage),true);assert.equal(readOptionalPreference("melior-density",storage),"compact");
 saveConsent(false,storage);assert.equal(map.get("melior-density"),undefined);assert.equal(map.get("session"),"secret");
});
test("never save emotional responses; dashboard adapts only to opted-in context",()=>{
 const draft={parent:"yes",roles:["work"],mode:"gentle",consent:true,moods:{parent:"low"},signals:"persistent"};
 assert.equal(contextFor({...draft,consent:false}),null);
 const ctx=contextFor(draft);assert.equal("moods" in ctx,false);assert.equal("signals" in ctx,false);assert.equal(validLifeContext({...ctx,signals:"persistent"}),false);assert.equal(contextActions(ctx)[0].action,"journal");assert.equal(checkInGuidance(draft.moods,draft.signals),true);
});
test("identity uses contextual parent title and preserves existing lists",()=>{
 assert.match(identitySections("woman","yes")[1][2],/La madre/);assert.match(identitySections("man","yes")[1][2],/El padre/);assert.equal(identitySections("woman","no").some(x=>x[0]==="fatherPrinciples"),false);
 const next=saveIdentityPrinciples(seed(),{principles:"Be honest\nListen",fatherPrinciples:"Family",partnerPrinciples:"Respect"},false);
 assert.deepEqual(personalOf(next).principles,["Be honest","Listen"]);assert.equal(personalOf(next).fatherPrinciples.length,0);assert.deepEqual(personalOf(next).partnerPrinciples,["Respect"]);assert.equal(validPersonal(next),true);assert.equal(validState(next),true);
});
test("catalog filters bilingual accents, every movement has a source and two poses, custom data validated",()=>{
 assert.equal(catalogResults({query:"biceps",equipment:"weights"})[0].id,"curl");
 assert.ok(EXERCISES.every(e=>e.source.startsWith("https://")&&POSES[e.pose]?.frames.length===2&&e.steps.length===3));
 const custom=[{id:"custom-example",title:"My exercise",group:"core",equipment:"body",note:""}];assert.equal(validCustomExercises(custom),true);assert.equal(validCustomExercises([null]),false);assert.equal(catalogResults({query:"my exercise",custom}).length,1);assert.equal(validState({...seed(),customExercises:custom}),true);
});
