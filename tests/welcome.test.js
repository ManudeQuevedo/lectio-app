import {statSync} from "node:fs";
import test from "node:test";import assert from "node:assert/strict";
import {registrationNeeded,registrationIdentity,saveRegistrationIdentity,readRegistrationUsername,introNeeded,beginIntroduction,finishIntroduction,validWelcomeState,welcomeTitle,welcomeSceneAt,welcomeDuration,welcomePositionIn,welcomeAudio,WELCOME_SCENES,welcomeCaption,WELCOME_SCENES as CAPTIONED} from "../lib/welcome.js";
import {authenticatePassword} from "../lib/login-submit.js";
test("new accounts register before onboarding, legacy complete accounts never see a forced intro",()=>{const pending={onboarding:{status:"pending"}};assert.equal(registrationNeeded(pending),true);assert.equal(registrationNeeded({...pending,registrationReady:true}),false);assert.equal(introNeeded({onboarding:{status:"complete"}}),false);assert.equal(validWelcomeState({onboarding:{status:"complete"}}),true)});
test("first introduction survives interruption, and finish or skip permanently dismisses it",()=>{const newState=beginIntroduction({registrationReady:true},{status:"complete"});assert.ok(introNeeded(JSON.parse(JSON.stringify(newState))));assert.ok(validWelcomeState(newState));for(const outcome of ["completed","skipped"]){const next=finishIntroduction(newState,outcome);assert.equal(introNeeded(next),false);assert.equal(beginIntroduction(next,next.onboarding).welcomeIntro,outcome);assert.ok(validWelcomeState(next))}assert.equal(validWelcomeState({welcomeIntro:"garbage"}),false)});
test("registration normalizes name and username and rejects malformed values",()=>{assert.deepEqual(registrationIdentity("  Ana  María ","Ana.M"),{fullName:"Ana María",username:"ana.m"});for(const pair of [["","ana"],["Ana","a"],["Ana","x/y"],["Ana","a@a"]])assert.throws(()=>registrationIdentity(...pair))});
test("username writes only to own RLS-scoped row; uniqueness error does not update name",async()=>{let saved,updated,filter;const client={from:table=>{assert.equal(table,"lectio_profiles");return {upsert:async (row,opts)=>{saved=row;assert.equal(opts.onConflict,"user_id");return {error:null}},select:()=>({eq:(field,value)=>{filter=[field,value];return {maybeSingle:async()=>({data:{username:"ana"},error:null})}}})}},auth:{updateUser:async value=>{updated=value;return {error:null}}}};await saveRegistrationIdentity(client,"own-id","Ana","ANA");assert.deepEqual(saved,{user_id:"own-id",username:"ana"});assert.deepEqual(updated,{data:{full_name:"Ana"}});assert.equal(await readRegistrationUsername(client,"own-id"),"ana");assert.deepEqual(filter,["user_id","own-id"]);client.from=()=>({upsert:async()=>({error:{code:"23505"}})});updated=null;await assert.rejects(saveRegistrationIdentity(client,"own-id","Ana","taken"),e=>e.code==="23505");assert.equal(updated,null)});
test("future signup forwards identity only as unverified metadata",async()=>{let received;const client={auth:{signUp:async p=>{received=p;return {data:{session:null}}}}};await authenticatePassword({client,signup:true,email:"a@example.test",password:"testpassword",origin:"https://example.test",language:"es",identity:registrationIdentity("Ana","ana")});assert.deepEqual(received.options.data,{language:"es",full_name:"Ana",registration_username:"ana"});});
test("welcome script is bilingual, bounded and personalizable",()=>{assert.equal(welcomeTitle("es","woman","ana"),"Bienvenida, ana");assert.equal(welcomeTitle("es","man","manu"),"Bienvenido, manu");assert.equal(welcomeTitle("es","other","sol"),"Te damos la bienvenida, sol");assert.equal(welcomeTitle("en","man","manu"),"Welcome, manu");for(const l of ["en","es"]){assert.equal(welcomeSceneAt(0,l).index,0);assert.equal(welcomeSceneAt(welcomeDuration(l),l).index,WELCOME_SCENES.length-1);assert.equal(welcomeSceneAt(welcomeDuration(l),l).progress,1)}assert.ok(WELCOME_SCENES.every(s=>s.title.length===2&&s.body.length===2&&s.cue.length===2&&s.seconds.length===2));});
test("welcome narration ships in both languages and keeps the story point across them",()=>{
 for(const l of ["en","es"]){const file=new URL("../public"+welcomeAudio(l),import.meta.url);
  // Constant 96 kbps, so the file size gives its length: it must match the scene timeline.
  assert.ok(Math.abs(statSync(file).size*8/96000-welcomeDuration(l))<1,l);}
 assert.equal(welcomePositionIn(0,"en","es"),0);assert.equal(welcomePositionIn(welcomeDuration("en"),"en","es"),welcomeDuration("es"));
 assert.equal(welcomePositionIn(WELCOME_SCENES[0].seconds[0],"en","es"),WELCOME_SCENES[0].seconds[1]);
});
test("welcome screen text complements the narration and every scene has its illustration",()=>{
 const plain=v=>v.toLowerCase().replace(/[^\p{L}\p{N} ]/gu,"").trim();
 for(const scene of WELCOME_SCENES){
  assert.ok(statSync(new URL("../public"+scene.image,import.meta.url)).size>0);
  for(const l of [0,1])assert.ok(!plain(scene.body[l]).includes(plain(scene.cue[l])),scene.cue[l]);
 }
});

test("subtitles show one spoken phrase at a time, in either language",()=>{
 for(const scene of CAPTIONED){
  assert.equal(scene.captions.map(r=>r[0]).join(" "),scene.body[0]);assert.equal(scene.captions.map(r=>r[1]).join(" "),scene.body[1]);
  for(const [column,language] of [[2,0],[3,1]]){const starts=scene.captions.map(r=>r[column]);assert.equal(starts[0],0);
   assert.ok(starts.every((t,i)=>i===0||t>starts[i-1]));assert.ok(starts.at(-1)<scene.seconds[language])}
 }
 const [first,second]=CAPTIONED[0].captions;
 assert.equal(welcomeCaption(0,"en","es"),first[1]);assert.equal(welcomeCaption(second[2],"en","en"),second[0]);
});
