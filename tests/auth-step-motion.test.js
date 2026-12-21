import test from "node:test";
import assert from "node:assert/strict";
import {animateAuthStep} from "../lib/auth-step-motion.js";

function element(height){
 const calls=[];
 const el={dataset:{},style:{height:"",removeProperty(k){this[k]=""}},getBoundingClientRect:()=>({height}),animate(frames,options){
  let resolve,reject;
  const finished=new Promise((a,b)=>{resolve=a;reject=b});
  const animation={frames,options,finished,complete:resolve,cancel(){reject(new Error("cancelled"))}};
  calls.push(animation);return animation;
 }};
 return {el,calls};
}
const turn=()=>new Promise(resolve=>setImmediate(resolve));
test("forward transition waits for exit, animates actual height and restores natural layout",async()=>{
 const viewport=element(420),email=element(420),password=element(260);
 let swaps=0,done=0;
 const transition=animateAuthStep(viewport.el,email.el,"forward",()=>swaps++,()=>done++,false);
 assert.equal(swaps,0);
 assert.equal(viewport.el.style.height,"420px");
 assert.equal(email.calls[0].frames[1].transform,"translateX(-20px)");
 email.calls[0].complete();await turn();
 assert.equal(swaps,1);
 transition.enter(password.el);
 assert.deepEqual(viewport.calls[0].frames,[{height:"420px"},{height:"260px"}]);
 assert.equal(password.calls[0].frames[0].transform,"translateX(20px)");
 viewport.calls[0].complete();password.calls[0].complete();await turn();
 assert.equal(viewport.el.style.height,"");assert.equal(viewport.el.dataset.transitioning,undefined);assert.equal(done,1);
});
test("back transition reverses direction and expands the viewport",async()=>{
 const viewport=element(260),password=element(260),email=element(420);
 const transition=animateAuthStep(viewport.el,password.el,"back",()=>{},()=>{},false);
 assert.equal(password.calls[0].frames[1].transform,"translateX(20px)");
 password.calls[0].complete();await turn();
 transition.enter(email.el);
 assert.deepEqual(viewport.calls[0].frames,[{height:"260px"},{height:"420px"}]);
 assert.equal(email.calls[0].frames[0].transform,"translateX(-20px)");
 viewport.calls[0].complete();email.calls[0].complete();await turn();
});
test("reduced motion or unavailable animation swaps synchronously",()=>{
 const viewport=element(420),email=element(420);let swaps=0;
 assert.equal(animateAuthStep(viewport.el,email.el,"forward",()=>swaps++,()=>{},true),null);
 assert.equal(animateAuthStep({},email.el,"forward",()=>swaps++,()=>{},false),null);
 assert.equal(swaps,2);assert.equal(viewport.calls.length,0);assert.equal(email.calls.length,0);
});
test("cancelling before exit prevents swapping and clears locked height",async()=>{
 const viewport=element(420),email=element(420);let swaps=0;
 const motion=animateAuthStep(viewport.el,email.el,"forward",()=>swaps++,()=>{},false);
 motion.cancel();await turn();
 assert.equal(swaps,0);assert.equal(viewport.el.style.height,"");assert.equal(viewport.el.dataset.transitioning,undefined);
});
test("onboarding fades out before swapping, fades in and expands smoothly",async()=>{
 const viewport=element(420),first=element(420),next=element(600);let swaps=0,done=0;
 const transition=animateAuthStep(viewport.el,first.el,"fade",()=>swaps++,()=>done++,false);
 assert.equal(swaps,0);assert.equal(first.calls[0].frames[1].opacity,0);
 assert.equal(first.calls[0].frames[1].transform,"translateX(0px)");
 first.calls[0].complete();await turn();assert.equal(swaps,1);
 transition.enter(next.el);assert.equal(next.calls[0].frames[0].opacity,0);
 assert.deepEqual(viewport.calls[0].frames,[{height:"420px"},{height:"600px"}]);
 next.calls[0].complete();viewport.calls[0].complete();await turn();assert.equal(done,1);
});
