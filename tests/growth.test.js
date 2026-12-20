import test from "node:test";
import assert from "node:assert/strict";
import {xp,validState,recordReading,recordReflection,rankBookWorks} from "../lib/reading.js";
import {sampleLibrary as seed} from "./library-fixture.js";
import {actionsOf,createAction,completeAction,connectIdeas,removeGrowthForEntries,reviewSchedule,dueReviews,saveReview,activityCalendar,knowledgeEntries,goalDays,quickPage,sessionMinutes} from "../lib/growth.js";
const values={chapter:"Chapter 1",liked:"The tiny habits idea provides leverage.",why:"Because consistent progress is sustainable.",critique:"Small changes are not always enough.",apply:"I will practice reading daily.",action:"Read after breakfast every morning."};
function withEntries(){let s=recordReflection(seed(),"atomic",values,null,"2026-12-18");return recordReflection(s,"discipline",{...values,chapter:"Chapter 2"},null,"2026-12-19")}
test("legacy state remains valid and daily XP does not decrease when goals are edited",()=>{
 const old=seed();assert.equal(validState(old),true);
 let s=recordReading(old,"atomic",5,10,false,"2026-12-18");s=recordReading(s,"atomic",15,10,false,"2026-12-18");
 assert.equal(goalDays(s),1);assert.equal(xp(s),70);assert.equal(xp({...s,goal:500}),70);
 const previous=structuredClone(s);for(const session of previous.sessions)delete session.goal;
 assert.ok(xp(previous)>=10+15*2);assert.equal(validState(previous),true);
});
test("actions track evidence, reject duplicates and award exactly once",()=>{
 const s=withEntries(),id=s.entries[0].id;
 assert.throws(()=>createAction(s,id,"Read","2026-02-30","2026-12-18"));
 assert.throws(()=>createAction(s,id,"Read","2026-12-17","2026-12-18"));
 const pending=createAction(s,id,"Read 10 pages","2026-12-20","2026-12-18");
 assert.equal(validState(pending),true);assert.equal(xp(pending),xp(s));
 assert.throws(()=>createAction(pending,id,"read 10 pages","2026-12-20","2026-12-18"));
 const action=actionsOf(pending)[0];
 assert.throws(()=>completeAction(pending,action.id,"ok","2026-12-20"));
 const finished=completeAction(pending,action.id,"I read 12 pages after breakfast.","2026-12-20");
 assert.equal(xp(finished)-xp(s),50);assert.equal(validState(finished),true);
 assert.throws(()=>completeAction(finished,action.id,"I read 12 pages after breakfast.","2026-12-20"));
 assert.equal(validState({...finished,actions:[{...action,entryId:"missing"}]}),false);
});
test("active recall waits until due and increases or resets interval",()=>{
 let s=withEntries(),entry=s.entries[0];assert.equal(reviewSchedule(s,entry).due,"2026-12-19");
 assert.equal(dueReviews(s,"2026-12-18").length,0);
 assert.throws(()=>saveReview(s,entry.id,"My best recollection today.",2,"2026-12-18"));
 s=saveReview(s,entry.id,"My best recollection today.",2,"2026-12-19");
 assert.equal(reviewSchedule(s,entry).due,"2026-12-22");assert.equal(validState(s),true);
 assert.throws(()=>saveReview(s,entry.id,"My best recollection today.",3,"2026-12-19"));
 s=saveReview(s,entry.id,"I could not remember enough.",1,"2026-12-22");
 assert.equal(reviewSchedule(s,entry).due,"2026-12-23");
});
test("knowledge connections, search, and deletion preserve referential integrity",()=>{
 let s=withEntries(),[a,b]=s.entries;
 s=connectIdeas(s,a.id,b.id,"Both authors emphasize consistent effort.");
 assert.equal(validState(s),true);
 assert.throws(()=>connectIdeas(s,b.id,a.id,"Another duplicate connection."));
 assert.equal(knowledgeEntries(s,"ryan holiday").length,1);
 assert.equal(knowledgeEntries(s,"tiny habits",a.bookId).length,1);
 s=createAction(s,a.id,"Read","2026-12-20","2026-12-18");
 s=saveReview(s,a.id,"Small daily steps are useful.",2,"2026-12-19");
 const removed={...removeGrowthForEntries(s,[a.id]),entries:[b]};
 assert.equal(validState(removed),true);assert.equal(removed.actions.length,0);assert.equal(removed.reviews.length,0);assert.equal(removed.connections.length,0);
});
test("calendar and reading presets use actual local day and respect total pages",()=>{
 const s=recordReading(seed(),"atomic",10,5,false,"2026-12-18");
 assert.deepEqual(activityCalendar(s,3,"2026-12-19"),[{date:"2026-12-17",pages:0},{date:"2026-12-18",pages:10},{date:"2026-12-19",pages:0}]);
 assert.equal(quickPage(315,320,15),320);assert.equal(sessionMinutes(65000),1);
});
test("ranking prefers exact work and excludes unrelated results while preserving different authors",()=>{
 const docs=[{key:"OL1W",title:"Database Internals",author_name:["Alex Petrov"]},{key:"OL2W",title:"Deep Work",author_name:["Cal Newport"]},{key:"OL3W",title:"Deep Work",author_name:["Cal Newport"]},{key:"OL4W",title:"Deep Work",author_name:["Another Author"]},{key:"OL5W",title:"Summary of Deep Work"}];
 assert.deepEqual(rankBookWorks(docs,"Deep Work").map(x=>x.key),["OL2W","OL4W"]);
 assert.equal(rankBookWorks(docs,"Cal Newport")[0].key,"OL2W");
});
