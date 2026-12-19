import test from "node:test";
import assert from "node:assert/strict";
import {markEntryIntent,consumeEntryIntent,clearEntryIntent} from "../lib/entry-motion.js";
const store=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
test("explicit entry is consumed once; a normal refresh has no intent",()=>{const s=store();markEntryIntent(1000,s);assert.equal(consumeEntryIntent(1100,s),true);assert.equal(consumeEntryIntent(1200,s),false)});
test("old and cancelled intents do not animate another session",()=>{const s=store();markEntryIntent(1000,s);assert.equal(consumeEntryIntent(901001,s),false);markEntryIntent(2000,s);clearEntryIntent(s);assert.equal(consumeEntryIntent(2100,s),false)});
