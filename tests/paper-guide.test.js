import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PAPER_GUIDES,PAPER_NOTE} from "../lib/paper-guide.js";

const pair=x=>Array.isArray(x)&&x.length===2&&x.every(t=>typeof t==="string"&&t.trim());

test("every paper guide states its purpose, steps, starters and source in both languages",()=>{
 assert.ok(pair(PAPER_NOTE));
 for(const [kind,g] of Object.entries(PAPER_GUIDES)){
  for(const key of ["purpose","evidence","after"])assert.ok(pair(g[key]),kind+" "+key);
  for(const key of ["steps","starters"])assert.ok(g[key].length>0&&g[key].every(pair),kind+" "+key);
  for(const text of g.evidence)assert.match(text,/\b(19|20)\d\d\b/,kind+" cites a year");
 }
});

test("each guide is offered next to its exercise",()=>{
 const source=["life","vent"].map(f=>readFileSync(new URL("../components/"+f+".jsx",import.meta.url),"utf8")).join("\n");
 for(const kind of Object.keys(PAPER_GUIDES))assert.ok(source.includes('"'+kind+'"'),kind);
});
