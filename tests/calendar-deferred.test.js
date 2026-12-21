import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {getPersonalDayPlan,addManualDayItem,updateDayItem} from "../lib/life-growth.js";
import {purgeLegacyCalendarConnections} from "../lib/calendar-client.js";

test("only personal items appear; editing does not erase previously imported data",()=>{
 const day="2026-12-20",old={id:"google:1",provider:"google",title:"Imported",decision:"pending"};
 let state={dayPlans:{[day]:[old,{id:"legacy",title:"Personal legacy"}]}};
 state=addManualDayItem(state,day,{title:"Read"});
 const personal=getPersonalDayPlan(state,day);
 assert.equal(personal.length,2);
 assert.ok(!personal.includes(old));
 state=updateDayItem(state,day,personal[1].id,{decision:"commit"});
 assert.equal(state.dayPlans[day][0],old);
 assert.equal(getPersonalDayPlan(state,day)[1].decision,"commit");
});
test("old credentials are purged without reading their values",()=>{
 const removed=[];
 purgeLegacyCalendarConnections({removeItem:key=>removed.push(key),getItem(){throw Error("must not read")}});
 assert.deepEqual(removed,["lectio-calendar-connections-v1"]);
 assert.doesNotThrow(()=>purgeLegacyCalendarConnections({removeItem(){throw Error("storage blocked")}}));
});
test("web calendar proxy and external connection controls are absent",()=>{
 assert.equal(existsSync(new URL("../app/api/calendar/icloud/route.js",import.meta.url)),false);
 const today=readFileSync(new URL("../components/today-panel.jsx",import.meta.url),"utf8");
 assert.doesNotMatch(today,/fetchAllCalendarEvents|syncBusyBlocks|signInWithOAuth|appPassword|accessToken/);
});
