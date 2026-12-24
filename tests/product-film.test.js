import test from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {drawFilm,sceneAt,filmAudio,FILM_LOGO,FILM_SECONDS,SCENES} from "../lib/product-film.js";
const file=path=>new URL("../public"+path,import.meta.url);
test("the story goes from overwhelmed, through the main features, to a better day and the logo",()=>{
 assert.deepEqual(SCENES.map(s=>s.id),["mom","work","newplace","chair","breathe","today","habits","journal","growth","better","together","end"]);
 for(const i of [0,1]){const starts=SCENES.map(s=>s.at[i]);assert.equal(starts[0],0);assert.ok(starts.every((v,n)=>n===0||v>starts[n-1]));assert.ok(starts.at(-1)<FILM_SECONDS)}
 assert.equal(sceneAt(FILM_SECONDS,"es").scene.id,"end");assert.equal(sceneAt(-1,"en").scene.id,"mom");
});
test("every illustration, animation, recording and the logo ship with the app",()=>{
 for(const src of [FILM_LOGO,filmAudio("en"),filmAudio("es"),...SCENES.flatMap(s=>[s.image,s.video,...(s.grid||[])]).filter(Boolean)])assert.ok(existsSync(file(src)),src);
});
test("every scene renders at UHD in both languages, with captions for exports",()=>{
 const calls=[];const ctx=new Proxy({canvas:{width:3840,height:2160},scale:(...a)=>calls.push(a),createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),measureText:s=>({width:s.length*12}),fillText:s=>calls.push(s)},{
  get(obj,key){return key in obj?obj[key]:()=>{}},set(obj,key,value){obj[key]=value;return true}
 });
 for(const [i,language] of ["en","es"].entries())for(const scene of SCENES)drawFilm(ctx,scene.at[i]+1,language,{},{captions:true,cta:true});
 assert.deepEqual(calls[0],[2,2]);
 for(const word of ["Growth","Crecimiento","Try it at melior.live","Pruébala en melior.live",SCENES[0].line[1]])assert.ok(calls.includes(word),word);
});
test("the film keeps playback controls only, the music control lives on the landing alone, and says what was made with AI without expanding anything",async()=>{
 const {readFileSync}=await import("node:fs");
 const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
 const film=read("components/product-film.jsx"),note=film.indexOf("The app uses no AI.");
 assert.ok(note>0&&note<film.indexOf("<details"));
 assert.match(film,/La app no usa IA\./);
 assert.doesNotMatch(film,/4K|MediaRecorder/);
 for(const control of [/"Restart"/,/"Mute"/,/"Video position"/,/film-transcript/])assert.match(film,control);
  assert.match(read("components/launch-nav.jsx"),/\{home&&<AmbientToggle className="landing-ambient-mobile"/);
 assert.doesNotMatch(read("components/lectio-gate.jsx"),/AmbientToggle/);
});
