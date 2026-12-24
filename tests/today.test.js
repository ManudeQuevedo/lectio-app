import test from "node:test";
import assert from "node:assert/strict";
import {seed,validState} from "../lib/reading.js";
import {saveHabit,markHabit,undoHabit,habitLog,activeHabits,needsReturn,todayHabit,nextPending,offerNext,habitStatus,stopForToday,resumeToday,setAskNext,identityLine,lifeStats,lifeXP,mergeLegacyCommitments} from "../lib/life.js";
import {dashboardProgress} from "../lib/dashboard-progress.js";

const day="2026-12-10",next="2026-12-11",later="2026-12-12";
const start=(title="Read")=>saveHabit(seed(),{title,minimum:"One page"},day);
const only=s=>activeHabits(s)[0];

test("a habit needs only a name and its smallest version",()=>{
 const s=start(),h=only(s);
 assert.equal(h.target,"One page");assert.equal(h.identity,"custom");assert.equal(h.identityText,"Read");assert.ok(h.cue);
 assert.ok(validState(s));
 assert.throws(()=>saveHabit(seed(),{title:"Read",minimum:""},day));
});

test("undo restores exactly what was there before",()=>{
 let s=start();const id=only(s).id;
 s=markHabit(s,id,"rest",{},day);s=markHabit(s,id,"minimum",{},day);s=markHabit(s,id,"target",{},day);
 assert.equal(lifeXP(s),15);
 s=undoHabit(s,id,day);assert.equal(habitLog(s,id,day).status,"minimum");
 s=undoHabit(s,id,day);assert.equal(habitLog(s,id,day).status,"rest");
 s=undoHabit(s,id,day);assert.equal(habitLog(s,id,day),undefined);
 assert.equal(lifeXP(s),0);assert.equal(undoHabit(s,id,day),s);assert.ok(validState(s));
});

test("a way back is offered only after an unrecorded scheduled day",()=>{
 let s=start();const h=only(s);
 assert.equal(needsReturn(s,h,day),false);
 assert.equal(needsReturn(s,h,next),true);
 assert.equal(needsReturn(markHabit(s,h.id,"minimum",{},day),h,next),false);
 assert.equal(needsReturn(markHabit(s,h.id,"missed",{next:"Smaller"},day),h,next),false);
 assert.equal(needsReturn(markHabit(s,h.id,"rest",{},next),h,next),false);
});

test("today shows what was just done, otherwise the next pending habit",()=>{
 let s=saveHabit(start("A"),{title:"B",minimum:"x"},day);const [a,b]=activeHabits(s);
 assert.equal(todayHabit(s,day).id,a.id);
 s=markHabit(s,a.id,"rest",{},day);assert.equal(todayHabit(s,day).id,b.id);
 s=markHabit(s,b.id,"minimum",{},day);assert.equal(todayHabit(s,day).id,b.id);
 assert.equal(todayHabit(seed(),day),null);
});

test("consistency waits for a week of records",()=>{
 let s=start();const id=only(s).id;
 for(let i=10;i<16;i++)s=markHabit(s,id,"minimum",{},"2026-12-"+i);
 assert.equal(lifeStats(s,"2026-12-15").consistency,null);
 s=markHabit(s,id,"minimum",{},"2026-12-16");
 assert.equal(lifeStats(s,"2026-12-16").consistency,100);
});

test("optional sections start off and existing records keep theirs",async()=>{
 const {moduleOn,saveModule,MODULES}=await import("../lib/modules.js");
 for(const k of MODULES)assert.equal(moduleOn(seed(),k),false,k);
 const withBook={...seed(),books:[{id:"b",title:"T",author:"A",pages:1,page:0,status:"want"}]};
 assert.equal(moduleOn(withBook,"reading"),true);
 assert.equal(moduleOn(saveModule(withBook,"reading",false),"reading"),false);
 assert.ok(validState(saveModule(seed(),"agenda",true)));
 assert.equal(validState({...seed(),modules:{nope:true}}),false);
});

test("long-term commitments merge once into the single list, without touching the originals",()=>{
 const legacy=(n,extra={})=>({id:"old-"+n,area:"family",title:"Call home "+n,why:"I want to stay close to them",smallStep:"Send one message",archived:false,createdAt:"2026-09-01",checkins:[{id:"c"+n,date:"2026-10-02",reflection:"Called on Sunday"}],...extra});
 const state={...seed(),commitments:[legacy(1),legacy(2),legacy(3),legacy(4),legacy(5,{archived:true}),{id:"broken"}]};
 const merged=mergeLegacyCommitments(state,"2026-12-23");
 assert.deepEqual(merged.life.commitments.map(c=>c.status),["active","active","active","paused","released"]);
 assert.equal(merged.life.commitments[0].id,"old-1");
 assert.equal(merged.life.commitments[0].next,"Send one message");
 assert.equal(merged.life.commitments[0].last,"2026-10-02");
 assert.equal(merged.commitments,state.commitments);
 assert.equal(validState(merged),true);
 assert.equal(mergeLegacyCommitments(merged,"2026-12-24"),merged);
});

const trio=n=>["A","B","C"].slice(0,n).reduce((s,title)=>saveHabit(s,{title,minimum:"x"},day),seed());

for(const count of [1,2,3])test("with "+count+" active habits the day closes only when nothing is pending",()=>{
 let s=trio(count),pick={};
 for(let i=0;i<count;i++){
  const h=todayHabit(s,day,pick);
  assert.equal(habitLog(s,h.id,day),undefined);
  s=markHabit(s,h.id,"minimum",{},day);pick={date:day,id:h.id};
  const next=offerNext(s,day,pick);
  if(i===count-1)assert.equal(next,null);
  else{assert.ok(next);pick={date:day,id:next.id}}
 }
});

test("stopping records nothing and undo still targets what was just done",()=>{
 let s=trio(3);const [a,b]=activeHabits(s);
 s=markHabit(s,a.id,"minimum",{},day);
 const pick={date:day,id:a.id},stopped=stopForToday(s,day);
 assert.equal(offerNext(stopped,day,pick),null);
 assert.equal(stopped.life,s.life);
 assert.ok(validState(stopped));
 assert.ok(offerNext(resumeToday(stopped),day,pick));
 const tomorrow=markHabit(stopped,a.id,"minimum",{},next);
 assert.ok(offerNext(tomorrow,next,{}));
 const never=setAskNext(tomorrow,false);
 assert.equal(offerNext(never,next,{}),null);
 assert.ok(offerNext(setAskNext(never,true),next,{}));
 assert.ok(validState(never));
 assert.equal(validState({...s,today:{askNext:"no"}}),false);
 s=markHabit(s,b.id,"minimum",{},day);
 assert.equal(todayHabit(s,day).id,b.id);
 assert.equal(habitLog(undoHabit(s,b.id,day),a.id,day).status,"minimum");
});

test("rest closes a habit for the day; reflecting leaves it open, behind the untouched ones",()=>{
 let s=trio(3);const [a,b,c]=activeHabits(s);
 s=markHabit(s,a.id,"minimum",{},day);s=markHabit(s,b.id,"rest",{},day);
 assert.equal(nextPending(s,day,a.id).id,c.id);
 s=markHabit(s,c.id,"missed",{next:"Smaller"},day);
 assert.equal(offerNext(s,day,{date:day,id:a.id}).id,c.id);
 let fresh=trio(2);const [x,y]=activeHabits(fresh);
 fresh=markHabit(fresh,x.id,"missed",{next:"Smaller"},day);
 assert.equal(todayHabit(fresh,day).id,y.id);
 fresh=markHabit(fresh,y.id,"minimum",{},day);
 assert.equal(offerNext(fresh,day,{date:day,id:y.id}).id,x.id);
 fresh=markHabit(fresh,x.id,"minimum",{},day);
 assert.equal(offerNext(fresh,day,{date:day,id:x.id}),null);
});

test("a habit saved with only a name shows no identity phrase, new or old",()=>{
 const h=only(start("Read"));
 assert.equal(identityLine(h),"");
 assert.equal(identityLine({...h,identityText:" read "}),"");
 assert.equal(identityLine({...h,identityText:"I learn every day"}),"I learn every day");
});

test("coming back counts after a silent gap or a reflection, never after rest or a pause",()=>{
 const count=s=>lifeStats(s,"2026-12-20").recoveryCount,d=n=>"2026-12-"+n;
 const base=start(),id=only(base).id,done=(s,n)=>markHabit(s,id,"minimum",{},d(n));
 const steady=done(done(base,10),11);
 assert.equal(habitLog(steady,id,d(11)).returned,false);
 const silent=done(done(base,10),14);
 assert.equal(habitLog(silent,id,d(14)).returned,true);assert.equal(count(silent),1);assert.equal(lifeStats(silent,d(14)).recoveryTime,3);
 const rested=done(markHabit(done(base,10),id,"rest",{},d(11)),12);
 assert.equal(habitLog(rested,id,d(12)).returned,false);
 const paused=done(habitStatus(habitStatus(done(base,10),id,"paused",d(11)),id,"active",d(15)),15);
 assert.equal(habitLog(paused,id,d(15)).returned,false);
 const sameDay=done(markHabit(done(base,10),id,"missed",{next:"Smaller",cause:"energy"},d(11)),11);
 assert.equal(habitLog(sameDay,id,d(11)).returned,true);assert.equal(lifeStats(sameDay,d(11)).causes.energy,1);
 assert.equal(dashboardProgress(sameDay,d(11),7).total.setbacks,1);
 const old={...silent,life:{...silent.life,logs:silent.life.logs.map(x=>({...x,returned:false}))}};
 assert.equal(dashboardProgress(old,d(14),7).total.returns,1);
 assert.ok(validState(silent));
});
