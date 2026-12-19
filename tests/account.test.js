import test from "node:test";
import assert from "node:assert/strict";
import {normalizeUsername,validUsername,validTotp,requiresMfa} from "../lib/account.js";
import {seed,validState,saveWorkspaceName,firstName,greetingKey} from "../lib/reading.js";
test("username is normalized and constrained",()=>{
 assert.equal(normalizeUsername(" Manu.Dev "),"manu.dev");
 for(const name of ["manu.dev","abc","reader-1","reader_1"])assert.equal(validUsername(name),true);
 for(const name of ["a","a@b.com","../abc","a b","Aaa","x".repeat(31)])assert.equal(validUsername(name),false);
});
test("verified factors require aal2",()=>{
 assert.equal(requiresMfa({currentLevel:"aal1",nextLevel:"aal2"}),true);
 assert.equal(requiresMfa({currentLevel:"aal2",nextLevel:"aal2"}),false);
 assert.equal(requiresMfa({currentLevel:"aal1",nextLevel:"aal1"}),false);
 assert.equal(validTotp("012345"),true);assert.equal(validTotp("1234567"),false);
});
test("workspace name remains compatible with old reading snapshots",()=>{
 const state=seed();assert.equal(validState(state),true);
 const next=saveWorkspaceName(state,"  The reading room  ");assert.equal(next.workspaceName,"The reading room");assert.equal(validState(next),true);assert.deepEqual(next.books,state.books);
 assert.throws(()=>saveWorkspaceName(state,"x".repeat(41)));assert.throws(()=>saveWorkspaceName(state," "));
});
test("greeting uses local hours and first name only",()=>{
 assert.equal(firstName(" Manu de Quevedo "),"Manu");assert.equal(firstName(""),"");
 for(const [hour,key] of [[7,"Buenos días"],[15,"Buenas tardes"],[22,"Buenas noches"],[2,"Buenas noches"]])assert.equal(greetingKey(new Date(2026,11,18,hour)),key);
});
