import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {keepPlace,localePath} from "../lib/language-switch.js";
import {filmPositionIn,sceneAt,FILM_SECONDS} from "../lib/product-film.js";

test("switching language keeps the same public page and leaves other addresses alone",()=>{
 assert.equal(localePath("/en","es"),"/es");
 assert.equal(localePath("/es/security","en"),"/en/security");
 assert.equal(localePath("/","es"),"");
 assert.equal(localePath("/english","es"),"");
});
test("the line being read stays at the same height when translated text moves it",()=>{
 let top=200;const scrolled=[],el={isConnected:true,parentElement:null,getBoundingClientRect:()=>({top})};
 const view={scrollY:900,innerWidth:390,innerHeight:800,scrollBy:o=>scrolled.push(o.top),document:{body:{},documentElement:{style:{}},elementFromPoint:()=>el}};
 keepPlace(()=>{top=260},view);
 assert.deepEqual(scrolled,[60]);
});
test("the landing film resumes at the same scene in the other recording",()=>{
 for(const t of [0,10,26,44,FILM_SECONDS])assert.equal(sceneAt(filmPositionIn(t,"en","es"),"es").scene.id,sceneAt(t,"en").scene.id);
});
test("the language link swaps text in place instead of loading a new page",()=>{
 assert.match(readFileSync(new URL("../components/launch-nav.jsx",import.meta.url),"utf8"),/onClick=\{switchInPlace\}/);
});
