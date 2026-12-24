import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resumeAudio,setAudioSession} from "../lib/audio-session.js";
test("the audio session changes on Safari and is ignored elsewhere",()=>{
 const nav={audioSession:{type:"auto"}};
 assert.equal(setAudioSession("playback",nav),true);assert.equal(nav.audioSession.type,"playback");
 assert.equal(setAudioSession("playback",{}),false);
 assert.equal(setAudioSession("playback",{audioSession:Object.freeze({type:"auto"})}),false);
});
test("a blocked or hanging audio context fails instead of loading forever",async()=>{
 await resumeAudio({state:"running",resume:async()=>{}});
 await assert.rejects(resumeAudio({state:"suspended",resume:()=>new Promise(()=>{})},10),/blocked/);
 await assert.rejects(resumeAudio({state:"interrupted",resume:async()=>{}}),/blocked/);
});
test("only the music button sounds over silent mode, a restored preference does not",()=>{
 const src=readFileSync(new URL("../components/ambient-audio.jsx",import.meta.url),"utf8");
 assert.match(src,/if\(chosen\)setAudioSession\("playback"\)/);
 assert.match(src,/stop\(\):void start\(true\)/);
 assert.match(src,/if\(enabled\)void start\(\)/);
});
