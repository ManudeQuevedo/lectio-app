import test from "node:test";
import assert from "node:assert/strict";
import {authenticatePassword} from "../lib/login-submit.js";
test("signup language is passed as non-authoritative metadata; redirect preserved",async()=>{
 let request;
 const client={auth:{signUp:async body=>{request=body;return {}}}};
 await authenticatePassword({client,signup:true,email:"test@example.com",password:"example-pass123",origin:"https://example.com",language:"es"});
 assert.deepEqual(request.options,{emailRedirectTo:"https://example.com/",data:{language:"es"}});
 await authenticatePassword({client,signup:true,email:"test@example.com",password:"example-pass123",origin:"https://example.com",language:"invalid"});
 assert.equal(request.options.data,undefined);
});
