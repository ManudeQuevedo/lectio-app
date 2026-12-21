import {test} from "node:test";
import assert from "node:assert/strict";
import {seed} from "../lib/reading.js";
import {readState,saveState,initializeState} from "../lib/cloud-state.js";
import {generateDataKey,isEncryptedState} from "../lib/crypto.js";
import {makeCipher} from "../lib/vault.js";
const cipher=makeCipher(await generateDataKey());
function fake(result){const calls=[];const q={select(v){calls.push(["select",v]);return q},eq(k,v){calls.push(["eq",k,v]);return q},update(v){calls.push(["update",v]);return q},insert(v){calls.push(["insert",v]);return q},async maybeSingle(){return result},async single(){return result}};return {calls,client:{from(table){calls.push(["from",table]);return q}}}}
test("reads only the active account",async()=>{const {client,calls}=fake({data:{user_id:"user-1",state:seed(),revision:3}});assert.equal((await readState(client,"user-1",cipher)).revision,3);assert.deepEqual(calls.find(x=>x[0]==="eq"),["eq","user_id","user-1"])});
test("writes require the expected revision",async()=>{const {client,calls}=fake({data:{user_id:"user-1",revision:4}});assert.equal(await saveState(client,"user-1",seed(),3,cipher),4);assert.deepEqual(calls.filter(x=>x[0]==="eq"),[["eq","user_id","user-1"],["eq","revision",3]])});
test("rejects stale updates instead of overwriting",async()=>{const {client}=fake({data:null});await assert.rejects(saveState(client,"user-1",seed(),3,cipher),{code:"CONFLICT"})});
test("initialization sets owner",async()=>{const {client,calls}=fake({data:{user_id:"user-1",state:await cipher.encryptState(seed()),revision:0}});await initializeState(client,"user-1",seed(),cipher);assert.equal(calls.find(x=>x[0]==="insert")[1].user_id,"user-1");assert.ok(isEncryptedState(calls.find(x=>x[0]==="insert")[1].state))});

test("missing cipher fails closed",async()=>{const {client,calls}=fake({data:null});await assert.rejects(readState(client,"user-1"));await assert.rejects(saveState(client,"user-1",seed(),0));assert.equal(calls.length,0)});
