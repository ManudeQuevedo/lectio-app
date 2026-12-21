"use client";
import AmbientToggle from "@/components/ambient-audio";
import {purgeLegacyCalendarConnections} from "@/lib/calendar-client";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import Script from "next/script";
import dynamic from "next/dynamic";
import {registrationIdentity} from "@/lib/welcome";
import {isSupportEmail,verifiedSupportIdentity} from "@/lib/admin-entry";
import {requiresMfa,normalizeUsername,validUsername} from "@/lib/account";
import {usePreferences} from "@/components/preferences";
import {ArrowLeft,ArrowRight,Moon,Sun,Mail} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {getSupabase} from "@/lib/supabase";
import WorkspaceLoading from "@/components/workspace-loading";
import {afterNextPaint,readLoginFields,authenticatePassword,authenticateMagicLink} from "@/lib/login-submit";
import {animateAuthStep} from "@/lib/auth-step-motion";
import {markEntryIntent,clearEntryIntent,consumeEntryIntent} from "@/lib/entry-motion";
import {stripAuthQuery} from "@/lib/workspace-routes";
function WorkspacePending(){const {t}=usePreferences();return <WorkspaceLoading><p role="status">{t("Conectando con Melior…")}</p></WorkspaceLoading>}
function MfaPending(){const {t}=usePreferences();return <p role="status">{t("Conectando con Melior…")}</p>}
// Keep authenticated code out of the anonymous login's initial module graph.
const Landing=dynamic(()=>import("@/components/landing"),{loading:WorkspacePending});
const Account=dynamic(()=>import("@/components/authenticated-account"),{loading:WorkspacePending});
const Lectio=dynamic(()=>import("@/components/lectio"),{loading:WorkspacePending});
const AdminMfaSetup=dynamic(()=>import("@/components/admin-entry").then(m=>m.AdminMfaSetup),{loading:MfaPending});
const AdminRedirect=dynamic(()=>import("@/components/admin-entry").then(m=>m.AdminRedirect),{loading:MfaPending});
const MfaChallenge=dynamic(()=>import("@/components/account-settings").then(m=>m.MfaChallenge),{loading:MfaPending});
function AuthGoals(){
 const {language}=usePreferences(),es=language==="es";
 const goals=es?["Construye hábitos que perduren.","Aprende algo nuevo cada día.","Vive según tus valores.","Vuelve a empezar con gratitud."]:["Build habits that last.","Learn something new every day.","Live by your values.","Begin again with gratitude."];
 return <aside className="auth-goals" aria-label={es?"Objetivos de Melior":"Melior goals"}>
  <div className="auth-goals-inner">
   <p className="auth-goals-kicker">{es?"Un día a la vez.":"One day at a time."}</p>
   <div className="auth-goals-words" aria-hidden="true">
    {goals.map((goal,index)=><span key={index} className="auth-goal" style={{"--goal-delay":index*5+"s"}}>{goal}</span>)}
   </div>
   <span className="sr-only">{goals.join(" ")}</span>
  </div>
 </aside>
}
function Frame({children}){
 const {language,theme,setLanguage,setTheme,t}=usePreferences();
 const languageLabel=language==="en"?"Switch to Spanish":"Cambiar a inglés";
 const themeLabel=language==="en"?(theme==="dark"?"Switch to light mode":"Switch to dark mode"):(theme==="dark"?"Cambiar a tema claro":"Cambiar a tema oscuro");
 return <main className="auth-frame">
  <div className="auth-preferences" role="group" aria-label={language==="en"?"Display preferences":"Preferencias de pantalla"}>
   <button type="button" aria-label={languageLabel} title={languageLabel} onClick={()=>setLanguage(language==="en"?"es":"en")}>{language.toUpperCase()}</button>
   <AmbientToggle/><button type="button" aria-label={themeLabel} title={themeLabel} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={18} aria-hidden="true"/>:<Moon size={18} aria-hidden="true"/>}</button>
  </div>
  <section className="auth-panel">
   <a className="auth-home-link" href="/"><ArrowLeft size={15} aria-hidden="true"/>{language==="es"?"Volver al inicio":"Back to home"}</a>
   <div className="auth-identity"><h1 className="sr-only">Melior</h1><div className="melior-auth-logo"><span aria-hidden="true" className="melior-vector melior-vector-full"/></div><p className="mt-2 font-mono text-[11px] tracking-wide text-muted-foreground">{t("El arte de convertirte.")}</p></div>
   {children}
  </section>
  <AuthGoals/>
 </main>
}
function Login({client,features,onAuthenticated,initialSignup=false}) {
 const {t,language,theme}=usePreferences();
 const en=language==="en", say=(a,b)=>en?a:b;
 const [step,setStep]=useState("identifier"),[identifier,setIdentifier]=useState(""),[signup,setSignup]=useState(initialSignup),[confirmed,setConfirmed]=useState(false),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false),[token,setToken]=useState("");
 const [signupIdentity,setSignupIdentity]=useState({fullName:"",username:""});
 const lock=useRef(false),last=useRef(0),captcha=useRef(null),widget=useRef(null),mounted=useRef(false),field=useRef(null),focusNext=useRef(false),viewport=useRef(null),stepContent=useRef(null),stepMotion=useRef(null);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stepMotion.current?.cancel();stepMotion.current=null}},[]);
 useLayoutEffect(()=>{stepMotion.current?.enter(stepContent.current)},[step,signup]);
 const siteKey=features?.turnstileSiteKey;
 useEffect(()=>{if(focusNext.current){focusNext.current=false;field.current?.focus({preventScroll:true})}},[step]);
 useEffect(()=>{
  if(!["password","magic"].includes(step)||!siteKey||!loaded||!captcha.current||!window.turnstile)return;
  widget.current=window.turnstile.render(captcha.current,{sitekey:siteKey,language,theme:theme==="dark"?"dark":"light",size:"flexible",callback:setToken,"expired-callback":()=>setToken(""),"error-callback":()=>setToken("")});
  return()=>{if(widget.current!==null)window.turnstile?.remove(widget.current);widget.current=null;setToken("")};
 },[step,siteKey,loaded,language,theme,signup]);
 function changeView(update,direction="forward"){
  if(lock.current||stepMotion.current)return;
  stepMotion.current=animateAuthStep(viewport.current,stepContent.current,direction,update,()=>{stepMotion.current=null});
 }
 async function submit(e){
  e.preventDefault();if(lock.current||stepMotion.current)return;
  if(step==="identifier"){
   const value=normalizeUsername(e.currentTarget.elements.namedItem("email").value);
   if(!signup&&!value.includes("@")&&(!features?.usernameLogin||!validUsername(value))){
    setMessage(say("Enter your email address or a configured username.","Introduce tu correo electrónico o un nombre de usuario configurado."));return;
   }
   if(signup){try{setSignupIdentity(registrationIdentity(e.currentTarget.elements.namedItem("fullName").value,e.currentTarget.elements.namedItem("username").value))}catch{setMessage(say("Review your name and username.","Revisa tu nombre y usuario."));return}}
   changeView(()=>{setIdentifier(value);setMessage("");focusNext.current=true;setStep("password")});return;
  }
  if(Date.now()-last.current<(step==="magic"?60000:signup?15000:2000)){setMessage(say("Please wait before trying again.","Espera antes de volver a intentarlo."));return}
  if(siteKey&&!token){setMessage(say("Complete the security verification before continuing.","Completa la verificación de seguridad antes de continuar."));return;}
  const {email,password}=step==="magic"?{email:String(e.currentTarget.elements.namedItem("email").value).trim().toLowerCase(),password:""}:readLoginFields(e.currentTarget);
  if(!signup&&!email.includes("@")&&(!features?.usernameLogin||!validUsername(normalizeUsername(email)))){setMessage(say("Enter your email address or a configured username.","Introduce tu correo electrónico o un nombre de usuario configurado."));return;}
  lock.current=true;last.current=Date.now();setBusy(true);setMessage("");
  try{
   // React can commit the disabled/busy button before SDK or fetch setup.
   await afterNextPaint();
   if(!mounted.current)return;
   if(step==="magic"){
    // Uniform response avoids exposing whether the address has an account.
    const {error}=await authenticateMagicLink({client,email,siteKey,token,origin:window.location.origin});
    if(error&&(!error.status||error.status>=500))throw error;
    if(mounted.current)setConfirmed("magic");
    return;
   }
   markEntryIntent();
   const {data,error}=await authenticatePassword({client,signup,email,password,siteKey,token,origin:window.location.origin,language,identity:signup?signupIdentity:undefined});
   if(error)throw error;
   if(data.session){onAuthenticated(data.session);return;}clearEntryIntent();if(signup&&!data.session)setConfirmed(true);
  }catch(err){clearEntryIntent();setMessage(step==="magic"?say("Unable to request a sign-in link. Try again later.","No se pudo solicitar el enlace. Intenta más tarde."):err.status===429?say("Too many requests. Please try again later.","Demasiados intentos. Intenta más tarde."):signup?say("Unable to complete registration. Check the details or try again later.","No se pudo completar el registro. Revisa tus datos o intenta más tarde."):say("Unable to sign in. Check your credentials or try again later.","No se pudo iniciar sesión. Revisa tus credenciales o intenta más tarde."))}
  finally{lock.current=false;if(mounted.current){setBusy(false);setToken("");if(widget.current!==null)window.turnstile?.reset(widget.current)}}
 }
 async function google(){
  if(lock.current||stepMotion.current)return;lock.current=true;setBusy(true);setMessage("");
  try{markEntryIntent();const {error}=await client.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/"}});if(error)throw error}
  catch{clearEntryIntent();setMessage(say("Google sign-in is unavailable. Try again or use email.","Google no está disponible. Intenta de nuevo o usa tu correo."));lock.current=false;setBusy(false)}
 }
 function magic(){const email=step==="identifier"?(field.current?.value||identifier):identifier;changeView(()=>{setIdentifier(email.includes("@")?email:"");setMessage("");setToken("");focusNext.current=true;setStep("magic")})}
 function back(){changeView(()=>{focusNext.current=true;setMessage("");setToken("");setStep("identifier")},"back")}
 function toggleSignup(){changeView(()=>{setSignup(v=>!v);setStep("identifier");setMessage("");setToken("");setIdentifier("");setSignupIdentity({fullName:"",username:""})},signup?"back":"forward")}
 if(confirmed)return <Frame><h2 className="auth-heading text-center">{say("Check your inbox","Revisa tu correo")}</h2><p className="auth-caption mt-3">{confirmed==="magic"?say("If an account exists, a one-time sign-in link will arrive shortly. Check your inbox and spam folder.","Si existe una cuenta, recibirás un enlace de acceso de un solo uso. Revisa tu bandeja y correo no deseado."):say("If eligible, you will receive a confirmation link. When you are ready, open it and we will find a starting point together.","Si corresponde, recibirás un enlace de confirmación. Cuando estés listo, ábrelo y encontraremos un punto de partida juntos.")}</p><a className="launch-primary mt-5" href="/?auth=signin">{say("Back to sign in","Volver a iniciar sesión")}</a></Frame>;
 return <Frame>
  <div className="auth-step-viewport" ref={viewport}>
  <div className="auth-step" ref={stepContent} key={(signup?"signup-":"login-")+step}>
   <h2 className="auth-heading text-center">{step==="magic"?say("Enter without a password","Entra sin contraseña"):step==="password"?signup?say("Create your password","Crea tu contraseña"):say("Enter your password","Introduce tu contraseña"):signup?t("Crea tu cuenta"):t("Bienvenido de vuelta")}</h2>
   {step==="magic"?<p className="auth-caption mt-2 text-center text-muted-foreground">{say("We’ll send a private, single-use link to your email.","Te enviaremos un enlace privado de un solo uso.")}</p>:step==="identifier"?<p className="auth-caption mt-2 text-center text-muted-foreground">{signup?say("A little better, every day.","Un poco mejor, cada día."):say("Your space to grow.","Tu espacio para crecer.")}</p>:<button type="button" className="auth-identifier-summary" disabled={busy} onClick={back}><ArrowLeft size={15} aria-hidden="true"/><span>{identifier}</span><span className="auth-edit-label">{say("Edit","Editar")}</span></button>}
   <form onSubmit={submit} aria-busy={busy} className="auth-form grid gap-4">
    {signup&&step==="identifier"&&<><label className="grid gap-2 text-sm">{say("Your name","Tu nombre")}<Input name="fullName" autoComplete="name" required maxLength={100} defaultValue={signupIdentity.fullName}/></label><label className="grid gap-2 text-sm">{say("Username","Nombre de usuario")}<Input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required minLength={3} maxLength={30} pattern="[a-zA-Z0-9][a-zA-Z0-9_.\\x2d]{2,29}" defaultValue={signupIdentity.username}/><span className="text-xs text-muted-foreground">{say("You will confirm your unique username after verifying your email.","Confirmarás tu usuario único después de verificar tu correo.")}</span></label></>}
    {step!=="password"?<label className="grid gap-2 text-sm">{step==="magic"||signup||!features?.usernameLogin?t("Correo electrónico"):say("Email or username","Correo o usuario")}
     <Input ref={field} name="email" type={step==="magic"||signup||!features?.usernameLogin?"email":"text"} defaultValue={identifier} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required/>
    </label>:<>
     <input type="hidden" name="email" autoComplete="username" value={identifier}/>
     <label className="grid gap-2 text-sm">{t("Contraseña")}<Input ref={field} name="password" type="password" minLength={signup?12:1} maxLength={signup?128:undefined} autoComplete={signup?"new-password":"current-password"} required/>{signup&&<span className="text-xs text-muted-foreground">{say("At least 12 characters.","Al menos 12 caracteres.")}</span>}</label>
    </>}
     {step!=="identifier"&&siteKey&&<><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={()=>setLoaded(true)} onError={()=>setMessage(say("Security verification could not load. Reload the page.","No se pudo cargar la verificación. Recarga la página."))}/><div ref={captcha} className="captcha-slot" aria-label={say("Security verification","Verificación de seguridad")}/></>}
    <Button type="submit" disabled={busy}>{busy?t("Conectando…"):step==="magic"?say("Send sign-in link","Enviar enlace de acceso"):step==="identifier"?<>{say("Continue","Continuar")}<ArrowRight aria-hidden="true"/></>:signup?t("Crear cuenta"):t("Iniciar sesión")}</Button>
   </form>
   {message&&<p role="status" className="mt-3 text-sm leading-relaxed">{message}</p>}
   {step==="magic"&&<Button type="button" variant="link" className="w-full mt-2" disabled={busy} onClick={back}><ArrowLeft aria-hidden="true"/>{say("Back to sign in","Volver a iniciar sesión")}</Button>}
   {!signup&&step!=="magic"&&<Button type="button" variant="outline" className="auth-magic w-full mt-3" disabled={busy} onClick={magic}><Mail aria-hidden="true"/>{say("Sign in with a magic link","Entrar con enlace mágico")}</Button>}
   {step==="identifier"&&<>
    <div className="auth-divider my-4 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border"/>{say("or","o")}<span className="h-px flex-1 bg-border"/></div>
    <Button type="button" variant="outline" className="auth-google w-full" disabled={busy} onClick={google}>{say("Continue with Google","Continuar con Google")}</Button>
    <a className="auth-switch-account mt-4 block text-center text-sm font-semibold" href="/beta">{say("Request beta access","Solicitar acceso a beta")}</a>
   </>}
  </div>
  </div>
  <p className="auth-legal">{say("By creating an account, you agree to the ","Al crear una cuenta, aceptas los ")}<a href="/terms" target="_blank" rel="noopener noreferrer">{say("Terms & Conditions","Términos y condiciones")}</a>{say(" and acknowledge the "," y reconoces el ")}<a href="/privacy" target="_blank" rel="noopener noreferrer">{say("Privacy Notice","Aviso de privacidad")}</a>.</p>
 </Frame>
}
function SecureSession({client,session,features,welcomeOnEntry}){
 const {t,language,theme}=usePreferences();
 const [check,setCheck]=useState(null),[retry,setRetry]=useState(0);
 const access=session.access_token;
 const status=check?.access===access&&check?.retry===retry?check.status:"checking";
 const factors=check?.factors||[];
 useEffect(()=>{
  let live=true;
  const finish=(status,factors=[])=>{if(live)setCheck({access,retry,status,factors})};
  (async()=>{try{
   const {data,error}=await client.auth.mfa.getAuthenticatorAssuranceLevel();
   if(error||!data||!["aal1","aal2"].includes(data.currentLevel))throw Error("Invalid session assurance");
   if(!live)return;
   const candidate=isSupportEmail(session.user);
   if(candidate){
    const {data:verified,error:verifyError}=await client.auth.getUser(access);
    if(verifyError||!verifiedSupportIdentity(session.user,verified?.user))throw Error("Unverified administrative identity");
    const {data:listed,error:factorError}=await client.auth.mfa.listFactors();
    if(factorError)throw factorError;
    const active=(listed?.totp||[]).filter(f=>f.status==="verified");
    if(data.currentLevel==="aal2"&&active.length){finish("admin");return}
    if(active.length){finish("challenge",active);return}
    finish("admin-enroll");return
   }
   if(requiresMfa(data)){
    const {data:listed,error:factorError}=await client.auth.mfa.listFactors();if(factorError)throw factorError;
    finish("challenge",(listed?.totp||[]).filter(f=>f.status==="verified"));
   }else finish("allowed");
  }catch{finish("error")}})();
  return()=>{live=false};
 },[client,access,retry,session.user.id,session.user.email]);
 async function signOut(){await client.auth.signOut({scope:"local"})}
 if(status==="admin")return <WorkspaceLoading><AdminRedirect/></WorkspaceLoading>;
 if(status==="admin-enroll")return <Frame><AdminMfaSetup client={client} onVerified={()=>setRetry(n=>n+1)} onSignOut={signOut}/></Frame>;
 if(status==="allowed")return <Account client={client} user={session.user} features={features} welcomeOnEntry={welcomeOnEntry}/>;
 if(status==="challenge")return <Frame><MfaChallenge key={factors.map(f=>f.id).join(",")} client={client} factors={factors} onVerified={()=>setRetry(n=>n+1)} onSignOut={signOut}/></Frame>;
 return <WorkspaceLoading error={status==="error"}><p role={status==="error"?"alert":"status"}>{status==="error"?(language==="es"?"No se pudo verificar la sesión.":"Could not verify the session."):t("Conectando con Melior…")}</p>{status==="error"&&<div className="flex gap-2"><Button onClick={()=>{setCheck(null);setRetry(n=>n+1)}}>{t("Reintentar")}</Button><Button variant="outline" onClick={signOut}>{t("Cerrar sesión")}</Button></div>}</WorkspaceLoading>
}

function ConfigurationError(){const {t}=usePreferences();return <p role="alert">{t("Configuración de Supabase incompleta. Utiliza una URL válida y una publishable key.")}</p>}
export default function LectioGate({config,features,configurationError=false,entry="landing"}){
 useEffect(()=>{purgeLegacyCalendarConnections()},[]);
 const {t}=usePreferences();const cloudConfigured=Boolean(config);
 const [client,setClient]=useState(null),[session,setSession]=useState(undefined),[error,setError]=useState(""),[entryUser,setEntryUser]=useState(null);
 const magicArrival=useRef(false);
 function acceptSession(s){const explicit=s&&consumeEntryIntent();if(s&&(explicit||magicArrival.current)){magicArrival.current=false;setEntryUser(s.user.id)}else if(!s){magicArrival.current=false;setEntryUser(null)};if(s&&typeof window!=="undefined"){const next=stripAuthQuery(window.location.href);if(next!==window.location.pathname+window.location.search+window.location.hash)window.history.replaceState({},"",next)}setSession(s)}

 useEffect(()=>{
  if(!cloudConfigured)return;let subscription,live=true,eventSeen=false;
  try{
   const params=new URLSearchParams(window.location.hash.slice(1));magicArrival.current=["magiclink","invite"].includes(params.get("type"))&&params.has("access_token");
   const c=getSupabase(config);setClient(c);
   const result=c.auth.onAuthStateChange((_event,s)=>{if(live){eventSeen=true;setError("");acceptSession(s)}});
   subscription=result.data.subscription;
   c.auth.getSession().then(({data,error})=>{if(!live||eventSeen)return;if(error)setError(error.message);else acceptSession(data.session)}).catch(e=>{if(live&&!eventSeen)setError(e.message)});
  }catch(e){if(live)setError(e.message)}
  return()=>{live=false;subscription?.unsubscribe()};
 },[cloudConfigured,config]);
 if(configurationError)return <WorkspaceLoading error><ConfigurationError/></WorkspaceLoading>;
 if(!cloudConfigured)return process.env.NODE_ENV==="production"?(entry==="landing"?<Landing/>:<WorkspaceLoading error><ConfigurationError/></WorkspaceLoading>):entry==="landing"?<Landing local/>:<Lectio/>;
 if(error)return <WorkspaceLoading error><p role="alert">{t(error)}</p><Button variant="outline" onClick={()=>location.reload()}>{t("Reintentar")}</Button></WorkspaceLoading>;
 // While the session is being checked, visitors without a saved session already get the server-rendered landing (no spinner, crawlable);
 // returning users (data-session hint set before paint) keep the spinner so the landing never flashes before their workspace.
 if(!client||session===undefined)return entry==="landing"?<><div className="landing-pending"><Landing/></div><div className="session-pending"><WorkspaceLoading><p role="status">{t("Conectando con Melior…")}</p></WorkspaceLoading></div></>:<WorkspaceLoading><p role="status">{t("Conectando con Melior…")}</p></WorkspaceLoading>;
 return session?<SecureSession key={session.user.id} client={client} session={session} features={features} welcomeOnEntry={entryUser===session.user.id}/>:entry==="landing"?<Landing/>:<Login key={entry} initialSignup={false} client={client} features={features} onAuthenticated={acceptSession}/>;
}


