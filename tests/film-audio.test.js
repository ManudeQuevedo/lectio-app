import test from "node:test";
import assert from "node:assert/strict";
import {renderSoundtrack,renderCooperatively,toAudioBuffer} from "../lib/film-audio.js";
test("cooperative fallback yields multiple times and matches worker renderer",async()=>{
 let yields=0;
 const result=await renderCooperatively(1000,async()=>{yields++});
 const expected=renderSoundtrack(1000);
 assert.ok(yields>=3);
 assert.deepEqual(result.left,expected.left);assert.deepEqual(result.right,expected.right);
});
test("fallback can be aborted between chunks",async()=>{
 const controller=new AbortController();
 await assert.rejects(renderCooperatively(1000,async()=>controller.abort(),controller.signal),/cancelled/);
});
test("worker samples can be copied into a stereo AudioBuffer",()=>{
 const pcm=renderSoundtrack(1000);
 const audio={sampleRate:1000,createBuffer:(n,length)=>{const channels=Array.from({length:n},()=>new Float32Array(length));return {getChannelData:i=>channels[i]}}};
 const buffer=toAudioBuffer(audio,pcm);assert.deepEqual(buffer.getChannelData(0),pcm.left);assert.deepEqual(buffer.getChannelData(1),pcm.right);
});
