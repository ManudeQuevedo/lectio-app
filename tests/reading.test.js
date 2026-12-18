import {test} from "node:test";
import assert from "node:assert/strict";
import {seed,recordReading,recordReflection,xp,streak,bestStreak,pagesToday,validState,isBookWork,coverSource,searchBooks} from "../lib/reading.js";
const values={chapter:"Capítulo 1",liked:"Me gustó la idea de mejorar poco a poco.",why:"Permite generar cambios sostenibles.",critique:"No todas las situaciones son iguales.",apply:"Voy a revisar mi rutina diaria.",action:"Mañana escribiré una lista a las 7."};
test("registro de lectura calcula XP y protege reflexión pendiente",()=>{const s=recordReading(seed(),"atomic",15,20,true,"2026-12-18");assert.equal(xp(s),40);assert.equal(pagesToday(s,new Date(2026,11,18)),15);assert.throws(()=>recordReading(s,"atomic",16,3,false));assert.equal(validState(s),true);});
test("reflexión exige aplicación y evita duplicados",()=>{const s=recordReading(seed(),"atomic",15,20,true,"2026-12-18");assert.throws(()=>recordReflection(s,"atomic",{...values,action:""}));const next=recordReflection(s,"atomic",values,null,"2026-12-18");assert.equal(xp(next),65);assert.equal(next.books[0].pendingReflection,false);assert.throws(()=>recordReflection(next,"atomic",values));});
test("racha y récord",()=>{let s=recordReading(seed(),"atomic",10,5,false,"2026-12-16");s=recordReading(s,"atomic",20,5,false,"2026-12-17");s=recordReading(s,"atomic",30,5,false,"2026-12-18");assert.equal(streak(s,new Date(2026,11,19)),3);assert.equal(bestStreak(s),3);assert.equal(streak(s,new Date(2026,11,20)),0);});

test("catalogue filters derivative works while retaining legitimate books",()=>{
  const doc=(title,key="/works/OL123W",subtitle)=>({title,key,subtitle});
  for(const title of ["Summary: Deep Work by Cal Newport","Resumen de Hábitos Atómicos","Practice Workbook Based on Deep Work","Deep Work: Study Guide","Résumé de Deep Work","Crucial Conversations 5 Books Collection Set","Review of Atomic Habits","Guide to Cal Newport’s Deep Work"])assert.equal(isBookWork(doc(title)),false,title);
  for(const title of ["Deep Work","Atomic Habits","A Guide to the Good Life","A Study in Scarlet","The Art of War","Introduction to Mathematical Analysis","Abstract Algebra","Analysis of Algorithms"])assert.equal(isBookWork(doc(title)),true,title);
  assert.equal(isBookWork(doc("Deep Work","/books/OL123M")),false);
  assert.equal(isBookWork(doc("Time-Block Planner")),false);
  assert.equal(isBookWork({...doc("DEEP WORK: Rules for Focused Success de Cal Newport"),author_name:["Richesse Durable"]},"Deep Work Cal Newport"),false);
  assert.equal(isBookWork({...doc("DEEP WORK: Rules for Focused Success de Cal Newport"),author_name:["Cal Newport"]},"Deep Work Cal Newport"),true);
  assert.equal(isBookWork(doc("Deep Work","/works/OL123W","A Study Guide")),false);
});
test("missing Open Library cover requests a 404 and rejects unsafe URLs",()=>{
  assert.equal(coverSource("https://covers.openlibrary.org/b/id/123-L.jpg"),"https://covers.openlibrary.org/b/id/123-L.jpg?default=false");
  assert.equal(coverSource("http://example.com/a.jpg"),"");
  assert.equal(coverSource("https://example.com/a.jpg"),"https://example.com/a.jpg");
});
test("catalogue keeps original ordering, skips summaries and deduplicates works",async t=>{
  t.mock.method(globalThis,"fetch",async url=>{
    assert.equal(url.searchParams.get("limit"),"50");
    return {ok:true,json:async()=>({docs:[
      {key:"/works/OL1W",title:"Summary of Deep Work"},
      {key:"/works/OL2W",title:"Deep Work", author_name:["Cal Newport"], cover_i:123},
      {key:"OL2W",title:"Deep Work"},
      {key:"/works/OL3W",title:"So Good They Can't Ignore You"}
    ]})};
  });
  const results=await searchBooks("Deep Work");
  assert.deepEqual(results.map(b=>b.title),["Deep Work","So Good They Can't Ignore You"]);
  assert.equal(results[0].cover,"https://covers.openlibrary.org/b/id/123-L.jpg?default=false");
});
