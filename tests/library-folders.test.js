import test from "node:test";
import assert from "node:assert/strict";
import {validState,libraryFolders,folderName,saveFolder,classifySubjects,filterLibrary,isSelfHelp,recordReflection} from "../lib/reading.js";
import {sampleLibrary as seed} from "./library-fixture.js";
test("legacy snapshots remain valid and derive folder IDs",()=>{
 const state=seed();assert.equal(validState(state),true);
 assert.ok(libraryFolders(state).some(f=>f.id==="Desarrollo personal"));
});
test("rename preserves book IDs, classification and history",()=>{
 const state=seed();const next=saveFolder(state,{id:"Desarrollo personal",name:"Growth"});
 assert.equal(folderName(libraryFolders(next),"Desarrollo personal"),"Growth");
 assert.deepEqual(next.books,state.books);assert.equal(isSelfHelp(next.books[0]),true);
 assert.equal(validState(next),true);
 assert.throws(()=>recordReflection(next,"atomic",{chapter:"1",liked:"An adequately long response",why:"An adequately long response",critique:"An adequately long response"},null));
});
test("custom folders persist when empty and duplicate names are rejected",()=>{
 const next=saveFolder(seed(),{name:"Cloud Engineering"});
 const f=libraryFolders(next).find(x=>x.name==="Cloud Engineering");
 assert.ok(f.id.startsWith("custom:"));assert.ok(validState(next));
 assert.throws(()=>saveFolder(next,{name:" cloud engineering "}));
 const book={...seed().books[0],category:f.id};const assigned={...next,books:[book]};
 assert.equal(filterLibrary(assigned.books,{category:f.id}).length,1);
});
test("catalog metadata suggests categories without inventing missing ones",()=>{
 assert.equal(classifySubjects(["Self-help techniques","Habits"]),"Desarrollo personal");
 assert.equal(classifySubjects(["Software engineering"]),"Técnico");
 assert.equal(classifySubjects(["Non-fiction"]),"No ficción");
 assert.equal(classifySubjects(["Fiction","Historical fiction"]),"Ficción");
 assert.equal(classifySubjects(undefined),"Otro");
});
test("library filters compose and do not mutate source books",()=>{
 const books=seed().books;assert.equal(filterLibrary(books,{status:"want",category:"Desarrollo personal",rating:"0",query:"holiday"})[0].id,"discipline");
 assert.equal(filterLibrary(books,{status:"done"}).length,0);
 assert.deepEqual(filterLibrary(books,{sort:"title"}).map(b=>b.id),["atomic","discipline"]);
 assert.equal(books[0].id,"atomic");
});
