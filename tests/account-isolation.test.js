import test from "node:test";
import assert from "node:assert/strict";
import {seed,validState} from "../lib/reading.js";
import {readState,initializeState,saveState,readDraft,storeDraft} from "../lib/cloud-state.js";

test("new accounts have no sample or shared personal data",()=>{
 const a=seed(), b=seed();
 assert.ok(validState(a)); assert.deepEqual(a.books,[]);
 a.books.push({id:"private"});
 assert.deepEqual(b.books,[]); assert.deepEqual(b.entries,[]); assert.deepEqual(b.sessions,[]);
});

function clientFor(data){
 const filters=[];
 const q={select(){return q},eq(k,v){filters.push([k,v]);return q},insert(){return q},update(){return q},maybeSingle:async()=>({data,error:null}),single:async()=>({data,error:null})};
 return {client:{from(){return q}},filters};
}

test("cloud reads and writes reject an unexpected owner, even if an API returns it",async()=>{
 const {client,filters}=clientFor({user_id:"B",state:seed(),revision:0});
 await assert.rejects(readState(client,"A"));
 assert.deepEqual(filters,[["user_id","A"]]);
 await assert.rejects(initializeState(client,"A",seed()));
 await assert.rejects(saveState(client,"A",seed(),0));
});
test("cloud accepts only matching owner and preserves revision check",async()=>{
 const {client,filters}=clientFor({user_id:"A",state:seed(),revision:1});
 assert.equal((await readState(client,"A")).user_id,"A");
 assert.equal(await saveState(client,"A",seed(),0),1);
 assert.deepEqual(filters,[["user_id","A"],["user_id","A"],["revision",0]]);
});
test("drafts do not transfer between accounts or from the old shared key",()=>{
 const map=new Map([["lectio-v1",JSON.stringify(seed())]]);
 globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 try{storeDraft("A",seed(),0);assert.ok(readDraft("A"));assert.equal(readDraft("B"),null)}finally{delete globalThis.localStorage}
});
