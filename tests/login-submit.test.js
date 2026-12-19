import test from "node:test";
import assert from "node:assert/strict";
import {afterNextPaint,readLoginFields,authenticatePassword} from "../lib/login-submit.js";

function clock(hidden=false){
 let id=0,frames=new Map(),timers=new Map();
 const host={document:{visibilityState:hidden?"hidden":"visible"},requestAnimationFrame:fn=>{frames.set(++id,fn);return id},cancelAnimationFrame:n=>frames.delete(n),setTimeout:(fn,delay)=>{timers.set(++id,{fn,delay});return id},clearTimeout:n=>timers.delete(n)};
 return {host,frames,timers,frame(){const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn())},fire(delay){for(const [key,entry] of [...timers])if(entry.delay===delay){timers.delete(key);entry.fn()}}};
}
test("auth preparation waits for a frame and following task",async()=>{
 const c=clock();let started=false;
 const p=afterNextPaint(c.host).then(()=>{started=true});
 await Promise.resolve();assert.equal(started,false);
 c.frame();await Promise.resolve();assert.equal(started,false);
 c.fire(0);await p;assert.equal(started,true);assert.equal(c.timers.size,0);
});
test("background and stalled frame fallback cannot hang",async()=>{
 const hidden=clock(true);const a=afterNextPaint(hidden.host);hidden.fire(0);await a;assert.equal(hidden.frames.size,0);
 const stalled=clock();const b=afterNextPaint(stalled.host);stalled.fire(250);await b;assert.equal(stalled.frames.size,0);
});
test("credential snapshot normalizes only the identifier",()=>{
 const fields={email:{value:" Example@Email.TEST "},password:{value:"  test password  "}};
 const snapshot=readLoginFields({elements:{namedItem:name=>fields[name]}});
 fields.password.value="changed";
 assert.deepEqual(snapshot,{email:"example@email.test",password:"  test password  "});
});
test("email login forwards captcha and signup preserves redirect",async()=>{
 const calls=[];const client={auth:{signInWithPassword:async v=>(calls.push(v),{data:{session:"ok"}}),signUp:async v=>(calls.push(v),{data:{session:null}})}};
 const params={client,email:"test@example.test",password:"pass",siteKey:"configured",token:"test-token",origin:"https://example.test"};
 await authenticatePassword({...params,signup:false});
 await authenticatePassword({...params,signup:true});
 assert.deepEqual(calls,[{email:params.email,password:params.password,options:{captchaToken:params.token}},{email:params.email,password:params.password,options:{captchaToken:params.token,emailRedirectTo:"https://example.test/"}}]);
});
test("username login uses existing endpoint and session flow; 429 retained",async()=>{
 let requestBody,session;const client={auth:{setSession:async v=>(session=v,{data:{session:v}})}};
 const params={client,email:"example",password:"pass",token:"test-token"};
 await authenticatePassword({...params,request:async (url,opts)=>{assert.equal(url,"/api/auth/username");requestBody=JSON.parse(opts.body);return {ok:true,json:async()=>({access_token:"test-access",refresh_token:"test-refresh"})}}});
 assert.deepEqual(requestBody,{identifier:"example",password:"pass",captchaToken:"test-token"});
 assert.deepEqual(session,{access_token:"test-access",refresh_token:"test-refresh"});
 await assert.rejects(authenticatePassword({...params,request:async()=>({ok:false,status:429})}),e=>e.status===429);
});
