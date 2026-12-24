import test from "node:test";
import assert from "node:assert/strict";
import {createHabitReminder} from "../lib/wellbeing.js";

const cipher={encryptText:async t=>"enc:v1:"+t,decryptText:async t=>t.replace("enc:v1:","")};
function fakeClient(rows){
 return {from:()=>({
  select:()=>({eq:()=>({order:async()=>({data:rows,error:null})})}),
  insert:async row=>{rows.push({id:"r"+rows.length,...row,at_time:row.at_time+":00"});return {error:null}},
  update:patch=>({eq:(_,id)=>({eq:async()=>{Object.assign(rows.find(r=>r.id===id),patch);return {error:null}}})})
 })};
}

test("forgetting creates one encrypted daily reminder per habit and hour",async()=>{
 const rows=[],client=fakeClient(rows);
 await createHabitReminder(client,"u","Read","08:00",cipher);
 await createHabitReminder(client,"u","Read","08:00",cipher);
 assert.equal(rows.length,1);
 assert.equal(rows[0].title,"enc:v1:Read");
 assert.equal(rows[0].frequency,"daily");
 await createHabitReminder(client,"u","Read","21:00",cipher);
 assert.equal(rows.length,2);
});
test("asking again resumes a paused reminder instead of duplicating it",async()=>{
 const rows=[{id:"r0",user_id:"u",title:"enc:v1:Read",at_time:"08:00:00",frequency:"daily",active:false}];
 await createHabitReminder(fakeClient(rows),"u","Read","08:00",cipher);
 assert.equal(rows.length,1);
 assert.equal(rows[0].active,true);
});
