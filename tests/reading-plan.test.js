import test from "node:test";
import assert from "node:assert/strict";
import {planFor,bookPlan,saveBookPlan,saveGeneralPlan,validPlan,startTimer,remaining,pauseTimer,resumeTimer,clock} from "../lib/reading-plan.js";
import {squareCrop} from "../lib/profile-photo.js";
import {seed,validState} from "../lib/reading.js";

const state={...seed(),books:[{id:"b",title:"T",author:"A",pages:100,page:0,status:"want"}]};

test("a book follows the general goal until it has its own",()=>{
 assert.deepEqual(planFor(state,state.books[0]),{kind:"pages",amount:15,time:""});
 const next=saveBookPlan(state,"b",{kind:"minutes",amount:30,time:"21:00"});
 assert.deepEqual(bookPlan(next.books[0]),{kind:"minutes",amount:30,time:"21:00"});
 assert.ok(validState(next));
});
test("a minutes goal keeps the pages goal older builds read",()=>{
 const next=saveGeneralPlan(state,{kind:"minutes",amount:20});
 assert.equal(next.goal,15);assert.equal(next.goalMinutes,20);
 assert.equal(planFor(next,next.books[0]).amount,20);
 assert.ok(validState(next));
});
test("plans out of range are refused",()=>{
 assert.equal(validPlan({kind:"minutes",amount:241}),false);
 assert.equal(validPlan({kind:"pages",amount:0}),false);
 assert.throws(()=>saveBookPlan(state,"b",{kind:"pages",amount:5,time:"25:00"}));
});
test("the countdown survives pause and resume",()=>{
 const t=startTimer("b",2,0);
 const paused=pauseTimer(t,30000);
 assert.equal(remaining(paused,999999),90000);
 assert.equal(remaining(resumeTimer(paused,100000),160000),30000);
 assert.equal(remaining(t,500000),0);
 assert.equal(clock(90000),"01:30");
});
test("the profile photo is a centered square of at most 600 px",()=>{
 assert.deepEqual(squareCrop(2000,1000),{sx:500,sy:0,source:1000,size:600});
 assert.deepEqual(squareCrop(300,400),{sx:0,sy:50,source:300,size:300});
});
