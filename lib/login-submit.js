// Yield until after the next frame opportunity, not merely a microtask.
// A bounded timer keeps submissions moving if rAF pauses (e.g. a background tab).
export function afterNextPaint(host=globalThis){
 return new Promise(resolve=>{
  if(typeof host.requestAnimationFrame!=="function"||host.document?.visibilityState==="hidden"){
   host.setTimeout(resolve,0);return;
  }
  let done=false,frame,task,fallback;
  function finish(){
   if(done)return;
   done=true;
   if(frame!==undefined)host.cancelAnimationFrame?.(frame);
   if(task!==undefined)host.clearTimeout(task);
   if(fallback!==undefined)host.clearTimeout(fallback);
   resolve();
  }
  fallback=host.setTimeout(finish,250);
  frame=host.requestAnimationFrame(()=>{task=host.setTimeout(finish,0)});
 });
}

// Read only the two controls used by login; avoid a full FormData serialization
// (and its synchronous formdata event). Capture before yielding to paint.
export function readLoginFields(form){
 return {email:String(form.elements.namedItem("email").value).trim().toLowerCase(),password:String(form.elements.namedItem("password").value)};
}

// Keep authentication semantics intact; no network or SDK work starts until
// the submit handler has yielded. Never store or log the credential snapshot.
export async function authenticatePassword({client,signup,email,password,siteKey,token,origin,language,identity,request=globalThis.fetch}){
 const options=siteKey?{captchaToken:token}:{};
 if(!signup&&!email.includes("@")){
  const res=await request("/api/auth/username",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({identifier:email,password,captchaToken:token})});
  if(!res.ok){const err=Error("Sign-in failed");err.status=res.status;throw err}
  const credentials=await res.json();
  return client.auth.setSession({access_token:credentials.access_token,refresh_token:credentials.refresh_token});
 }
 return signup?client.auth.signUp({email,password,options:{...options,emailRedirectTo:origin+"/",...((["en","es"].includes(language)||identity)?{data:{...(["en","es"].includes(language)?{language}:{}),...(identity?{full_name:identity.fullName,registration_username:identity.username}:{})}}:{})}}):client.auth.signInWithPassword({email,password,options});
}


// Existing accounts only. Supabase enforces its own email rate limit and CAPTCHA.
export function authenticateMagicLink({client,email,siteKey,token,origin}){
 return client.auth.signInWithOtp({email:email.trim().toLowerCase(),options:{shouldCreateUser:false,emailRedirectTo:origin+"/",...(siteKey?{captchaToken:token}:{})}});
}
