import test from "node:test";
import assert from "node:assert/strict";
import {seed,getLibraryCounts,libraryContext,filterLibrary} from "../lib/reading.js";
import {DESKTOP_NAV,MOBILE_NAV,activeRoute,SCOPE} from "../lib/navigation.js";

test("navigation renders each destination once, including Progress",()=>{
 for(const items of [DESKTOP_NAV,MOBILE_NAV]){
  const ids=items.map(x=>x.id);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(ids.filter(id=>id==="progreso").length,1);
 }
 assert.equal(DESKTOP_NAV.some(x=>x.id==="ajustes"),false);
});
test("exactly one route is active for every view",()=>{
 for(const view of ["inicio","biblioteca","por-leer","leyendo","leidos","categorias","diario","conocimiento","progreso","compromisos","actividad","reset","editor"]){
  assert.equal(DESKTOP_NAV.filter(x=>x.id===activeRoute(view,DESKTOP_NAV)).length,1,view);
  assert.equal(MOBILE_NAV.filter(x=>x.id===activeRoute(view,MOBILE_NAV)).length,1,view);
 }
 assert.deepEqual(MOBILE_NAV.map(x=>x.id),["inicio","compromisos","diario","progreso"]);
 // Optional sections open from Today, so Today stays highlighted.
 assert.equal(activeRoute("leyendo",MOBILE_NAV),"inicio");
 assert.equal(activeRoute("conocimiento",MOBILE_NAV),"inicio");
});
const exampleBooks=[{id:"a",title:"Atomic Habits",author:"James Clear",status:"reading",pages:320,page:0},{id:"b",title:"Meditations",author:"Marcus Aurelius",status:"want",pages:200,page:0}];
test("sidebar shelves and header totals come from the same helper",()=>{
 const books=[...exampleBooks,{...exampleBooks[0],id:"x",status:"done"}];
 const all=getLibraryCounts(books);
 assert.deepEqual([all.total,all.want,all.reading,all.done],[3,1,1,1]);
 assert.equal(all.want+all.reading+all.done,all.total);
 const visible=filterLibrary(books,{status:SCOPE.leyendo,query:"atomic"});
 const reading=getLibraryCounts(books,{scope:SCOPE.leyendo,visible});
 assert.equal(reading.scopeTotal,reading.reading);
 assert.equal(reading.visible,1);
});
test("explicit loading, empty and no-match phases",()=>{
 assert.equal(getLibraryCounts(exampleBooks,{ready:false}).phase,"loading");
 assert.equal(getLibraryCounts([]).phase,"empty");
 assert.equal(getLibraryCounts(exampleBooks,{scope:"done",visible:[]}).phase,"empty-scope");
 assert.equal(getLibraryCounts(exampleBooks,{visible:[]}).phase,"no-match");
 assert.equal(getLibraryCounts(undefined).total,0);
});
test("context label lists active refinements",()=>{
 assert.equal(libraryContext().filtered,false);
 const c=libraryContext({status:"want",query:" holiday ",rating:"0"});
 assert.deepEqual(c.parts.map(p=>p.type),["status","rating","query"]);
 assert.equal(c.parts[2].value,"holiday");
});

