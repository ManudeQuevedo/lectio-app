"use client";
import {useEffect,useRef,useState} from "react";
import {Download} from "lucide-react";
import Script from "next/script";
import Image from "next/image";
import {AccountSettings,MfaChallenge} from "@/components/account-settings";
import {requiresMfa,normalizeUsername,validUsername} from "@/lib/account";
import ReminderSettings,{disconnectDevice} from "@/components/reminder-settings";
import Lectio from "@/components/lectio";
import {usePreferences} from "@/components/preferences";
import {Moon,Sun} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {Input} from "@/components/ui/input";
import {getSupabase} from "@/lib/supabase";
import {seed,validState,STORAGE_KEY,firstName} from "@/lib/reading";
import {readState,initializeState,saveState,readDraft,storeDraft,clearDraft} from "@/lib/cloud-state";
function Frame({children}){
 const {language,theme,setLanguage,setTheme,t}=usePreferences();
 const languageLabel=language==="en"?"Switch to Spanish":"Cambiar a inglés";
 const themeLabel=language==="en"?(theme==="dark"?"Switch to light mode":"Switch to dark mode"):(theme==="dark"?"Cambiar a tema claro":"Cambiar a tema oscuro");
 return <main className="auth-frame">
  <div className="auth-preferences" role="group" aria-label={language==="en"?"Display preferences":"Preferencias de pantalla"}>
   <button type="button" aria-label={languageLabel} title={languageLabel} onClick={()=>setLanguage(language==="en"?"es":"en")}>{language.toUpperCase()}</button>
   <button type="button" aria-label={themeLabel} title={themeLabel} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={18} aria-hidden="true"/>:<Moon size={18} aria-hidden="true"/>}</button>
  </div>
  <section className="auth-panel">
   <div className="auth-identity"><h1 className="sr-only">Melior</h1><div className="melior-auth-logo"><Image src="/melior-logo-complete.png" alt="" width={2688} height={1512} sizes="(max-width: 767px) 220px, 320px" className="melior-brand-image logo-light" priority/><Image src="/melior-logo-complete-dark.png" alt="" width={3456} height={1152} sizes="(max-width: 767px) 220px, 320px" className="melior-brand-image logo-dark" priority/></div><p className="mt-2 font-mono text-[11px] tracking-wide text-muted-foreground">{t("El arte de convertirte.")}</p></div>
   {children}
  </section>
 </main>
}
function Login({client,features,onAuthenticated}) {
 const {t,language}=usePreferences();
 const en=language==="en", say=(a,b)=>en?a:b;
 const [signup,setSignup]=useState(false),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false),[token,setToken]=useState("");
 const lock=useRef(false),last=useRef(0),captcha=useRef(null),widget=useRef(null);
 const siteKey=features?.turnstileSiteKey;
 useEffect(()=>{
  if(!siteKey||!loaded||!captcha.current||!window.turnstile)return;
  widget.current=window.turnstile.render(captcha.current,{sitekey:siteKey,language,callback:setToken,"expired-callback":()=>setToken(""),"error-callback":()=>setToken("")});
  return()=>{if(widget.current!==null)window.turnstile?.remove(widget.current);widget.current=null;setToken("")};
 },[siteKey,loaded,language,signup]);
 async function submit(e){
  e.preventDefault();if(lock.current)return;
  if(Date.now()-last.current<(signup?15000:2000)){setMessage(say("Please wait before trying again.","Espera antes de volver a intentarlo."));return}
  if(siteKey&&!token){setMessage(say("Complete the security verification before continuing.","Completa la verificación de seguridad antes de continuar."));return;}
  const f=new FormData(e.currentTarget),email=String(f.get("email")).trim().toLowerCase(),password=String(f.get("password"));
  if(!signup&&!email.includes("@")&&(!features?.usernameLogin||!validUsername(normalizeUsername(email)))){setMessage(say("Enter your email address or a configured username.","Introduce tu correo electrónico o un nombre de usuario configurado."));return;}
  lock.current=true;last.current=Date.now();setBusy(true);setMessage("");
  try{
   const options=siteKey?{captchaToken:token}:{};
   let result;
   if(!signup&&!email.includes("@")){const res=await fetch("/api/auth/username",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({identifier:email,password,captchaToken:token})});if(!res.ok){const err=Error("Sign-in failed");err.status=res.status;throw err}const credentials=await res.json();result=await client.auth.setSession({access_token:credentials.access_token,refresh_token:credentials.refresh_token})}
   else result=signup?await client.auth.signUp({email,password,options:{...options,emailRedirectTo:window.location.origin+"/"}}):await client.auth.signInWithPassword({email,password,options});
   const {data,error}=result;
   if(error)throw error;
   if(data.session){onAuthenticated(data.session);return;}if(signup&&!data.session)setMessage(say("If eligible, you will receive an email to confirm your account.","Si corresponde, recibirás un correo para confirmar tu cuenta."));
  }catch(err){setMessage(err.status===429?say("Too many requests. Please try again later.","Demasiados intentos. Intenta más tarde."):signup?say("Unable to complete registration. Check the details or try again later.","No se pudo completar el registro. Revisa tus datos o intenta más tarde."):say("Unable to sign in. Check your credentials or try again later.","No se pudo iniciar sesión. Revisa tus credenciales o intenta más tarde."))}
  finally{lock.current=false;setBusy(false);setToken("");if(widget.current!==null)window.turnstile?.reset(widget.current)}
 }
 async function google(){
  if(lock.current)return;lock.current=true;setBusy(true);setMessage("");
  try{const {error}=await client.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/"}});if(error)throw error}
  catch{setMessage(say("Google sign-in is unavailable. Try again or use email.","Google no está disponible. Intenta de nuevo o usa tu correo."));lock.current=false;setBusy(false)}
 }
 return <Frame><h2 className="auth-heading text-center">{signup?t("Crea tu cuenta"):t("Bienvenido de vuelta")}</h2>
 <p className="auth-caption mt-2 text-center text-muted-foreground">{t("Tu biblioteca y diario son privados y se sincronizan entre dispositivos.")}</p>
 <form onSubmit={submit} className="auth-form mt-6 grid gap-4"><label className="grid gap-2 text-sm">{signup||!features?.usernameLogin?t("Correo electrónico"):say("Email or username","Correo o usuario")}<Input name="email" type={signup||!features?.usernameLogin?"email":"text"} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required/></label>
 <label className="grid gap-2 text-sm">{t("Contraseña")}<Input name="password" type="password" minLength={signup?12:1} maxLength={signup?128:undefined} autoComplete={signup?"new-password":"current-password"} required/>{signup&&<span className="text-xs text-muted-foreground">{say("At least 12 characters.","Al menos 12 caracteres.")}</span>}</label>
 {siteKey&&<><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={()=>setLoaded(true)} onError={()=>setMessage(say("Security verification could not load. Reload the page.","No se pudo cargar la verificación. Recarga la página."))}/><div ref={captcha} className="max-w-full overflow-x-auto"/></>}
 <Button type="submit" disabled={busy}>{busy?t("Conectando…"):signup?t("Crear cuenta"):t("Iniciar sesión")}</Button></form>
 {message&&<p role="status" className="mt-3 text-sm leading-relaxed">{message}</p>}
 <div className="auth-divider my-4 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border"/>{say("or","o")}<span className="h-px flex-1 bg-border"/></div>
 <Button type="button" variant="outline" className="auth-google w-full" disabled={busy} onClick={google}>{say("Continue with Google","Continuar con Google")}</Button>
 <Button disabled={busy} variant="link" className="auth-switch-account mt-4 w-full" onClick={()=>{setSignup(!signup);setToken("");setMessage("")}}>{signup?t("Ya tengo cuenta"):t("Crear una cuenta")}</Button></Frame>
}
function WorkspaceLoading({children,error=false}){return <main className="workspace-loading" aria-busy={!error}><div className="flex flex-col items-center gap-4 text-center">{!error&&<span className="workspace-spinner" aria-hidden="true"/>}{children}</div></main>}
function download(state){const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="melior-draft.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function Account({client,user,features}){const {t}=usePreferences();const id=user.id;const [data,setData]=useState(null),[status,setStatus]=useState("loading"),[error,setError]=useState(""),[epoch,setEpoch]=useState(0);const revision=useRef(null),current=useRef(null),pending=useRef(null),writing=useRef(false),live=useRef(false),loadGeneration=useRef(0);
function localBackup(state,rev){try{storeDraft(id,state,rev)}catch{setError(t("No se pudo guardar el respaldo local. Descárgalo antes de cerrar la app."))}}
async function sync(){if(writing.current||!pending.current||!live.current)return;writing.current=true;setStatus("saving");try{while(pending.current&&live.current){const next=pending.current;pending.current=null;const base=revision.current;try{revision.current=await saveState(client,id,next,base)}catch(e){pending.current=pending.current||next;throw e}if(!live.current)return;if(pending.current)localBackup(pending.current,revision.current);else{try{clearDraft(id)}catch{}}}if(live.current){setStatus("saved");setError("")}}catch(e){if(live.current){setStatus(e.code==="CONFLICT"?"conflict":"error");setError(t(e.message)||t("Error de sincronización."));localBackup(pending.current,revision.current)}}finally{writing.current=false}}
async function load({discard=false}={}){const generation=++loadGeneration.current;setStatus("loading");setError("");try{let row=await readState(client,id);if(!live.current||generation!==loadGeneration.current)return;if(!row){let initial=seed();try{const previous=JSON.parse(localStorage.getItem(STORAGE_KEY));if(validState(previous)&&window.confirm(t("¿Importar la biblioteca local de este navegador a tu nueva cuenta?")))initial=previous}catch{}row=await initializeState(client,id,initial)}if(!live.current||generation!==loadGeneration.current)return;revision.current=row.revision;current.current=row.state;setData(row.state);setEpoch(e=>e+1);pending.current=null;const draft=discard?null:readDraft(id);if(discard)try{clearDraft(id)}catch{}if(draft){if(draft.revision===row.revision){current.current=draft.state;setData(draft.state);pending.current=draft.state;sync()}else{current.current=draft.state;setData(draft.state);pending.current=draft.state;setStatus("conflict");setError(t("Hay cambios locales sin sincronizar y una versión más nueva en la nube."))}}else setStatus("saved")}catch(e){if(live.current&&generation===loadGeneration.current){setStatus("load-error");setError(t(e.message)||t("No se pudo abrir la biblioteca."))}}}
useEffect(()=>{live.current=true;load();return()=>{live.current=false;loadGeneration.current++}},[id]);
function change(next){current.current=next;setData(next);pending.current=next;localBackup(next,revision.current);if(status!=="conflict")sync()}
async function signOut(){if(writing.current||pending.current){if(!confirm(t("Hay cambios pendientes. ¿Cerrar sesión? El borrador permanece en este navegador.")))return}try{await disconnectDevice(client,id)}catch{setError(t("No se pudo desconectar este dispositivo. Intenta nuevamente."));return}const {error}=await client.auth.signOut({scope:"local"});if(error)setError(t(error.message))}
if(!data||status==="loading"||status==="load-error")return <WorkspaceLoading error={status==="load-error"}><p role={status==="load-error"?"alert":"status"}>{status==="load-error"?error:t("Cargando tu biblioteca…")}</p>{status==="load-error"&&<div className="mt-4 flex gap-2"><Button onClick={()=>load()}>{t("Reintentar")}</Button><Button variant="outline" onClick={signOut}>{t("Cerrar sesión")}</Button></div>}</WorkspaceLoading>;
const conflict=status==="conflict";
const issue=(error||conflict||status==="error")?<div role="alert" className="mb-4 border border-border bg-card p-3 text-sm"><p>{error||t("Sin sincronizar")}</p><div className="mt-2 flex flex-wrap gap-2">{(status==="error"||conflict)&&<Button size="sm" variant="outline" onClick={()=>download(current.current)}><Download/> {t("Descargar borrador")}</Button>}{status==="error"&&<Button size="sm" variant="outline" onClick={sync}>{t("Reintentar")}</Button>}{conflict&&<Button size="sm" variant="outline" onClick={()=>{if(confirm(t("¿Descartar el borrador local y cargar la versión remota? Descárgalo antes si quieres conservarlo.")))load({discard:true})}}>{t("Cargar nube")}</Button>}</div></div>:null;
return <Lectio key={epoch} cloudState={data} onCloudChange={change} firstName={firstName(user.user_metadata?.full_name||user.user_metadata?.name||user.user_metadata?.first_name)} onSignOut={signOut} syncIssue={issue} account={<AccountSettings client={client} user={user} features={features}/>} profile={<ReminderSettings client={client} user={user} vapidKey={features?.vapidPublicKey}/>}/>}
function SecureSession({client,session,features}){
 const {t,language}=usePreferences();
 const [status,setStatus]=useState("checking"),[factors,setFactors]=useState([]),[retry,setRetry]=useState(0);
 useEffect(()=>{let live=true;(async()=>{try{
  const {data,error}=await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if(error)throw error;
  if(!live)return;
  if(!data||!["aal1","aal2"].includes(data.currentLevel))throw Error("Invalid session assurance");
  if(requiresMfa(data)){
   const {data:listed,error:factorError}=await client.auth.mfa.listFactors();if(factorError)throw factorError;
   if(live){setFactors((listed?.totp||[]).filter(f=>f.status==="verified"));setStatus("challenge")}
  }else setStatus("allowed");
 }catch{if(live)setStatus("error")}})();return()=>{live=false}},[client,session.access_token,retry]);
 async function signOut(){await client.auth.signOut({scope:"local"})}
 if(status==="allowed")return <Account client={client} user={session.user} features={features}/>;
 if(status==="challenge")return <Frame><MfaChallenge key={factors.map(f=>f.id).join(",")} client={client} factors={factors} onVerified={()=>setRetry(n=>n+1)} onSignOut={signOut}/></Frame>;
 return <WorkspaceLoading error={status==="error"}><p role={status==="error"?"alert":"status"}>{status==="error"?(language==="es"?"No se pudo verificar la sesión.":"Could not verify the session."):t("Conectando con Melior…")}</p>{status==="error"&&<div className="flex gap-2"><Button onClick={()=>{setStatus("checking");setRetry(n=>n+1)}}>{t("Reintentar")}</Button><Button variant="outline" onClick={signOut}>{t("Cerrar sesión")}</Button></div>}</WorkspaceLoading>
}

function ConfigurationError(){const {t}=usePreferences();return <p role="alert">{t("Configuración de Supabase incompleta. Utiliza una URL válida y una publishable key.")}</p>}
export default function LectioGate({config,features,configurationError=false}){
 const {t}=usePreferences();const cloudConfigured=Boolean(config);
 const [client,setClient]=useState(null),[session,setSession]=useState(undefined),[error,setError]=useState("");
 useEffect(()=>{
  if(!cloudConfigured)return;let subscription,live=true,eventSeen=false;
  try{
   const c=getSupabase(config);setClient(c);
   const result=c.auth.onAuthStateChange((_event,s)=>{if(live){eventSeen=true;setError("");setSession(s)}});
   subscription=result.data.subscription;
   c.auth.getSession().then(({data,error})=>{if(!live||eventSeen)return;if(error)setError(error.message);else setSession(data.session)}).catch(e=>{if(live&&!eventSeen)setError(e.message)});
  }catch(e){if(live)setError(e.message)}
  return()=>{live=false;subscription?.unsubscribe()};
 },[cloudConfigured,config]);
 if(configurationError)return <WorkspaceLoading error><ConfigurationError/></WorkspaceLoading>;
 if(!cloudConfigured)return <Lectio/>;
 if(error)return <WorkspaceLoading error><p role="alert">{t(error)}</p><Button variant="outline" onClick={()=>location.reload()}>{t("Reintentar")}</Button></WorkspaceLoading>;
 if(!client||session===undefined)return <WorkspaceLoading><p role="status">{t("Conectando con Melior…")}</p></WorkspaceLoading>;
 return session?<SecureSession key={session.user.id} client={client} session={session} features={features}/>:<Login client={client} features={features} onAuthenticated={setSession}/>;
}

