import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PARTS,GROUP_PART,FOCUS,TRAINING,partOfMesh,recommendations,startingLevel} from "../lib/anatomy.js";
import {MUSCLES} from "../lib/muscles.js";
test("every atlas part maps to a saved muscle group and offers both training types",()=>{
 for(const [id,part] of Object.entries(PARTS)){
  assert.ok(MUSCLES[part.group],id);
  for(const mode of ["calisthenics","gym"]){
   assert.deepEqual(TRAINING[id][mode].map(x=>x.level),[1,2,3],id+" "+mode);
   for(const x of TRAINING[id][mode])assert.ok(x.name[0]&&x.name[1]&&x.cue[0]&&x.cue[1]&&x.name.every(n=>n.length<=100),id);
  }
 }
 for(const group of Object.keys(MUSCLES))assert.equal(PARTS[GROUP_PART[group]].group,group);
});
test("suggestions start at the chosen level without hiding the others",()=>{
 assert.equal(recommendations("chest","gym",startingLevel("chest","female"))[0].level,1);
 assert.equal(recommendations("chest","gym",startingLevel("chest","male"))[0].level,2);
 assert.equal(recommendations("glutes","gym",startingLevel("glutes","male"))[0].level,1);
 assert.equal(recommendations("chest","gym",3).length,3);
});
test("both body models contain a mesh for every selectable part",()=>{
 for(const sex of ["male","female"]){
  const file=readFileSync(new URL(`../public/models/anatomy-${sex}.glb`,import.meta.url));
  const gltf=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
  const found=new Set(gltf.nodes.filter(n=>n.mesh!==undefined).map(n=>partOfMesh(n.name)));
  for(const id of Object.keys(PARTS))assert.ok(found.has(id),sex+" "+id);
 }
});
test("each body has a focus list made of real parts",()=>{
 for(const sex of ["male","female"]){assert.ok(FOCUS[sex].length);for(const id of FOCUS[sex])assert.ok(PARTS[id],id)}
});
