import test from "node:test";
import assert from "node:assert/strict";
import {seed,validState,xp} from "../lib/reading.js";
import {ventsOf,acceptVents,saveVent,deleteVent,VENT_MAX} from "../lib/vents.js";
import {legal} from "../lib/legal-copy.js";

const day="2026-12-24";
test("nothing is saved without consent, and old backups stay valid",()=>{
 assert.ok(validState(seed()));
 assert.equal(seed().vents,undefined);
 assert.throws(()=>saveVent(seed(),"hi",day));
});
test("entries are saved and deleted, earn nothing and never change other records",()=>{
 const base=acceptVents(seed(),day),s=saveVent(base,"  A hard night  ",day);
 assert.equal(ventsOf(s).entries[0].text,"A hard night");
 assert.ok(validState(s));
 assert.equal(xp(s),xp(base));
 assert.equal(s.life,base.life);
 assert.deepEqual(ventsOf(deleteVent(s,ventsOf(s).entries[0].id)).entries,[]);
 assert.throws(()=>saveVent(base,"   ",day));
 assert.throws(()=>saveVent(base,"x".repeat(VENT_MAX+1),day));
 assert.equal(validState({...seed(),vents:{consent:"yes",entries:[]}}),false);
});
test("both privacy notices describe the space",()=>{
 assert.ok(legal.privacy.en.sections.some(([h])=>h==="The Let it out space"));
 assert.ok(legal.privacy.es.sections.some(([h])=>h==="El espacio de Desahogo"));
});
