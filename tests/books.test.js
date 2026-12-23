import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {bookEditions,coverImage,catalogueRequest} from "../lib/books-server.js";
import {coverReference,normalizeIsbn,validCoverData,MAX_COVER_CHARS} from "../lib/covers.js";
import {seed,validState} from "../lib/reading.js";

const image=(bytes=200)=>new Response(new Uint8Array(bytes),{headers:{"content-type":"image/jpeg"}});
const missing=()=>new Response("",{status:404});

test("earlier cover links resolve to a cover id or ISBN",()=>{
 assert.deepEqual(coverReference("https://covers.openlibrary.org/b/id/123-L.jpg?default=false"),{coverId:123});
 assert.deepEqual(coverReference("https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg"),{isbn:"9780735211292"});
 assert.equal(coverReference("https://example.com/b/id/1-L.jpg"),null);
 assert.equal(normalizeIsbn("978-0-7352-1129-2"),"9780735211292");
 assert.equal(normalizeIsbn("../secret"),"");
});
test("a missing cover falls back from id to ISBN, then to none",async()=>{
 const asked=[];
 const found=await coverImage({coverId:9,isbn:"9780735211292"},async url=>{asked.push(url);return url.includes("/id/")?missing():image()});
 assert.ok(validCoverData(found));
 assert.deepEqual(asked,["https://covers.openlibrary.org/b/id/9-M.jpg?default=false","https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg?default=false"]);
 assert.equal(await coverImage({coverId:9},async()=>missing()),"");
 await assert.rejects(coverImage({coverId:"x",isbn:"y"},async()=>image()),/invalid_cover/);
});
test("a heavy or non-image answer never reaches the vault",async()=>{
 assert.equal(await coverImage({coverId:9},async()=>image(MAX_COVER_CHARS)),"");
 assert.equal(await coverImage({coverId:9},async()=>new Response("<html>",{headers:{"content-type":"text/html"}})),"");
 assert.equal(validState({...seed(),books:[{id:"b",title:"T",author:"A",pages:1,page:0,status:"want",coverData:"data:image/svg+xml;base64,AAAA"}]}),false);
});
test("editions keep only those that can be identified, covers first",async()=>{
 const editions=await bookEditions("/works/OL2W",async url=>{
  assert.equal(url,"https://openlibrary.org/works/OL2W/editions.json?limit=50");
  return Response.json({entries:[{key:"/books/A",isbn_13:["9780735211292"]},{key:"/books/B",covers:[-1,42],number_of_pages:320},{key:"/books/C"}]});
 });
 assert.deepEqual(editions.map(e=>[e.key,e.coverId,e.isbn]),[["/books/B",42,""],["/books/A",0,"9780735211292"]]);
 await assert.rejects(bookEditions("../../etc"),/invalid_work/);
 await assert.rejects(catalogueRequest({action:"search",q:"ab"}),/invalid_query/);
 await assert.rejects(catalogueRequest({action:"nope"}),/invalid_action/);
});
test("the catalogue route is private, POST only and never logs",()=>{
 const route=readFileSync(new URL("../app/api/books/route.js",import.meta.url),"utf8"),server=readFileSync(new URL("../lib/books-server.js",import.meta.url),"utf8");
 assert.match(route,/getVerifiedSession/);
 assert.doesNotMatch(route,/export async function GET/);
 assert.doesNotMatch(route+server,/console\./);
});
