import test from "node:test";
import assert from "node:assert/strict";
import {validResetState,lifeAreasOf,saveLifeArea,resetOf,saveResetAction,transitionResetAction,scheduleResetAction,saveResetIntention,RESET_IDEAS} from "../lib/personal-reset.js";
const base={books:[{id:"book"}],dayPlans:{}},day="2026-12-20";
const action={title:"My next step",step:"Do one small thing",phase:"build",areaId:"work",why:"My goal",day:""};
test("legacy state remains valid and reset does not alter other records",()=>{
 assert.equal(validResetState(base),true);assert.equal(RESET_IDEAS.length,15);
 const next=saveResetIntention(base,"A healthier direction");assert.equal(next.books,base.books);assert.equal(resetOf(next).intention,"A healthier direction");
});
test("custom areas are named and color coded, and archiving preserves history",()=>{
 const next=saveLifeArea(base,{name:"Family",color:"gold"}),area=lifeAreasOf(next).at(-1);
 const planned=saveResetAction(next,{...action,areaId:area.id});const archived=saveLifeArea(planned,{...area,archived:true});
 assert.equal(resetOf(archived).actions[0].areaId,area.id);assert.equal(validResetState(archived),true);
 assert.throws(()=>saveResetAction(archived,{...action,areaId:area.id}),/invalid_action/);
});
test("any phase may be selected, max 3 active, pause frees space",()=>{
 let state=base;for(let i=0;i<3;i++)state=saveResetAction(state,{...action,title:"Action "+i});
 assert.throws(()=>saveResetAction(state,action),/focus_limit/);
 state=transitionResetAction(state,resetOf(state).actions[0].id,"paused",day);
 state=saveResetAction(state,action);assert.equal(validResetState(state),true);
 assert.throws(()=>transitionResetAction(state,resetOf(state).actions[0].id,"active",day),/focus_limit/);
});
test("explicit scheduling creates one local flexible item with the chosen area without duplicates",()=>{
 const state=saveResetAction(base,action),id=resetOf(state).actions[0].id;
 const next=scheduleResetAction(state,id,day);
 assert.equal(next.dayPlans[day][0].lifeAreaId,"work");assert.equal(next.dayPlans[day][0].provider,"manual");assert.equal(resetOf(next).actions[0].day,day);
 assert.throws(()=>scheduleResetAction(next,id,day),/already_scheduled/);
 const finished=transitionResetAction(next,id,"done",day,"I learned something");assert.equal(resetOf(finished).actions[0].reflection,"I learned something");assert.equal(validResetState(finished),true);
});
test("invalid colors, dates and excess active actions are rejected",()=>{
 assert.throws(()=>saveLifeArea(base,{name:"X",color:"not-valid"}),/invalid_area/);
 assert.throws(()=>saveResetAction(base,{...action,day:"2026-02-30"}),/invalid_action/);
 assert.equal(validResetState({...base,lifeAreas:[{id:"bad"}]}),false);
});
