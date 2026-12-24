"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowRight,Sun,Moon} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {usePreferences} from "@/components/preferences";
import {readRegistrationUsername,saveRegistrationIdentity,registrationIdentity} from "@/lib/welcome";
export default function RegistrationIdentity({client,user,onComplete,onSignOut,issue}){
 const {language,theme,setLanguage,setTheme}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en;
 const [name,setName]=useState(user.user_metadata?.full_name||user.user_metadata?.name||""),[username,setUsername]=useState(user.user_metadata?.registration_username||""),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[retry,setRetry]=useState(0);
 const lock=useRef(false),live=useRef(false);
 useEffect(()=>{live.current=true;setReady(false);setError("");readRegistrationUsername(client,user.id).then(value=>{if(!live.current)return;if(value)setUsername(value);setReady(true)}).catch(()=>{if(live.current)setError("load")});return()=>{live.current=false}},[client,user.id,retry]);
 async function submit(e){
  e.preventDefault();if(lock.current||!ready)return;
  try{registrationIdentity(name,username)}catch{setError("invalid");return}
  lock.current=true;setBusy(true);setError("");
  try{const identity=await saveRegistrationIdentity(client,user.id,name,username);if(live.current)onComplete(identity)}
  catch(err){if(live.current)setError(err?.code==="23505"?"taken":"save")}
  finally{lock.current=false;if(live.current)setBusy(false)}
 }
 return <main className="onboarding-page registration-page"><header className="launch-nav"><a href="/" aria-label="Melior"><span className="melior-vector melior-vector-full launch-logo"/></a><div className="launch-nav-actions"><button onClick={()=>setLanguage(es?"en":"es")}>{language.toUpperCase()}</button><button aria-label={s("Change theme","Cambiar tema")} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button><button onClick={onSignOut}>{s("Sign out","Cerrar sesión")}</button></div></header><section className="onboarding-card registration-card" aria-labelledby="registration-title">{issue}<h1 id="registration-title" className="editorial-title">{s("Let’s get to know you.","Empecemos por conocerte.")}</h1><p className="text-muted-foreground">{s("How would you like to be addressed in your personal space? You can change these details in Settings.","¿Cómo te gustaría que te llamáramos en tu espacio personal? Puedes cambiar estos datos en Configuraciones.")}</p><form onSubmit={submit} className="grid gap-4 mt-6" aria-busy={busy}><label className="grid gap-2 text-sm">{s("Your name","Tu nombre")}<Input name="fullName" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required maxLength={100} disabled={busy}/></label><label className="grid gap-2 text-sm">{s("Username","Nombre de usuario")}<Input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={e=>setUsername(e.target.value)} required minLength={3} maxLength={30} pattern="[a-zA-Z0-9][a-zA-Z0-9_.\\x2d]{2,29}" disabled={!ready||busy} aria-describedby="registration-username-help"/><span id="registration-username-help" className="text-xs text-muted-foreground">{s("3–30 letters or numbers; dots, underscores and hyphens are allowed.","3–30 letras o números; se permiten puntos, guiones y guiones bajos.")}</span></label>{!ready&&!error&&<p role="status" className="text-sm">{s("Loading your profile…","Cargando tu perfil…")}</p>}{error&&<p role="alert" className="text-sm text-destructive">{error==="taken"?s("That username is unavailable. Choose another one.","Ese usuario no está disponible. Elige otro."):error==="invalid"?s("Review your name and username.","Revisa tu nombre y usuario."):s("We couldn’t save or load your profile. Please try again.","No pudimos guardar o cargar tu perfil. Intenta nuevamente.")}</p>}{error==="load"?<Button type="button" variant="outline" onClick={()=>setRetry(n=>n+1)}>{s("Retry","Reintentar")}</Button>:<Button type="submit" disabled={!ready||busy}>{busy?s("Saving…","Guardando…"):<>{s("Continue","Continuar")}<ArrowRight size={16}/></>}</Button>}</form></section></main>
}
