import test from "node:test";
import assert from "node:assert/strict";
import {drawFilm,makeSoundtrack,FILM_BPM,FILM_SECONDS,SCENES} from "../lib/product-film.js";
test("every scene has bilingual benefit copy and renders at UHD",()=>{
 const calls=[];const ctx=new Proxy({canvas:{width:3840,height:2160},scale:(...a)=>calls.push(a),createRadialGradient:()=>({addColorStop(){}}),measureText:s=>({width:s.length*12}),fillText:s=>calls.push(s)},{
  get(obj,key){return key in obj?obj[key]:()=>{}},set(obj,key,value){obj[key]=value;return true}
 });
 for(const language of ["en","es"])for(let i=0;i<SCENES.length;i++)drawFilm(ctx,i*5+2,language);
 assert.equal(SCENES.length,8);assert.deepEqual(calls[0],[2,2]);assert.equal(FILM_SECONDS,SCENES.length*5);assert.equal(FILM_BPM,120);assert.ok(calls.includes("Growth"));assert.ok(calls.includes("Crecimiento"));assert.ok(calls.includes("Movement"));assert.ok(calls.includes("Movimiento"));assert.ok(calls.includes("Personal reset"));assert.ok(calls.includes("Reinicio personal"));
});
test("procedural score is stereo, bounded and fades to silence",()=>{
 const sampleRate=1000;
 const audio={sampleRate,createBuffer:(channels,length,rate)=>{const data=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate:rate,getChannelData:i=>data[i]}}};
 const result=makeSoundtrack(audio);assert.equal(result.numberOfChannels,2);assert.equal(result.length,sampleRate*FILM_SECONDS);
 for(let i=0;i<2;i++){const a=result.getChannelData(i);assert.equal(a[0],0);assert.ok(Math.abs(a.at(-1))<.002);assert.ok(a.some(v=>Math.abs(v)>.02));assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))}
});
