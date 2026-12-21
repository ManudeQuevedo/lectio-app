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

import {generateDataKey,isEncryptedState} from "../lib/crypto.js";
import {makeCipher} from "../lib/vault.js";
const cipher=makeCipher(await generateDataKey());
function clientFor(data){
 const filters=[];
 const q={select(){return q},eq(k,v){filters.push([k,v]);return q},insert(){return q},update(){return q},maybeSingle:async()=>({data,error:null}),single:async()=>({data,error:null})};
 return {client:{from(){return q}},filters};
}

test("cloud reads and writes reject an unexpected owner, even if an API returns it",async()=>{
 const {client,filters}=clientFor({user_id:"B",state:seed(),revision:0});
 await assert.rejects(readState(client,"A",cipher));
 assert.deepEqual(filters,[["user_id","A"]]);
 await assert.rejects(initializeState(client,"A",seed(),cipher));
 await assert.rejects(saveState(client,"A",seed(),0,cipher));
});
test("cloud accepts only matching owner and preserves revision check",async()=>{
 const {client,filters}=clientFor({user_id:"A",state:seed(),revision:1});
 assert.equal((await readState(client,"A",cipher)).user_id,"A");
 assert.equal(await saveState(client,"A",seed(),0,cipher),1);
 assert.deepEqual(filters,[["user_id","A"],["user_id","A"],["revision",0]]);
});
test("drafts do not transfer between accounts or from the old shared key",async()=>{
 const map=new Map([["lectio-v1",JSON.stringify(seed())]]);
 globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 try{await storeDraft("A",seed(),0,cipher);assert.ok(await readDraft("A",cipher));assert.equal(await readDraft("B",cipher),null);assert.ok(isEncryptedState(JSON.parse(map.get("lectio-cloud-draft-v1:A"))));map.set("lectio-cloud-draft-v1:B",map.get("lectio-cloud-draft-v1:A"));await assert.rejects(readDraft("B",cipher));await assert.rejects(readDraft("A",makeCipher(await generateDataKey())))}finally{delete globalThis.localStorage}
});
