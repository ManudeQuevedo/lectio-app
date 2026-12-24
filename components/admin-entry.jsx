"use client";
import {useEffect,useRef,useState} from "react";
import {ShieldCheck} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {MfaEnrollmentDialog} from "@/components/mfa-enrollment-dialog";
import {usePreferences} from "@/components/preferences";
export function AdminRedirect(){
 const {language}=usePreferences();
 useEffect(()=>{window.location.replace("/admin")},[]);
 return <p role="status">{language==="es"?"Abriendo la administración de Melior…":"Opening Melior administration…"}</p>;
}
// First-time admin bootstrap is independent of the personal profile/vault.
export function AdminMfaSetup({client,onVerified,onSignOut}){
 const {language}=usePreferences(),s=(en,es)=>language==="es"?es:en;
 const [factor,setFactor]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const lock=useRef(false),live=useRef(true);
 useEffect(()=>{live.current=true;return()=>{live.current=false}},[]);
 async function run(action){
  if(lock.current)return;
  lock.current=true;setBusy(true);setError("");
  try{await action()}catch{if(live.current)setError(s("Could not complete verification. Try again.","No se pudo completar la verificación. Intenta nuevamente."))}
  finally{lock.current=false;if(live.current)setBusy(false)}
 }
 async function enroll(){
  await run(async()=>{
   const {data,error}=await client.auth.mfa.listFactors();if(error)throw error;
   // Never remove a verified factor. Clean up only abandoned, unverified TOTP setups
   // from this dedicated administrative enrollment flow.
   for(const pending of data?.all||[]){
    if(pending.status==="unverified"&&pending.factor_type==="totp"&&pending.friendly_name==="Melior Admin"){
     const {error}=await client.auth.mfa.unenroll({factorId:pending.id});if(error)throw error;
    }
   }
   const {data:created,error:enrollError}=await client.auth.mfa.enroll({factorType:"totp",friendlyName:"Melior Admin"});
   if(enrollError||!created?.id||!created.totp?.qr_code)throw Error();
   if(live.current)setFactor(created);
  })
 }
 async function verify(code){
  if(!/^\d{6}$/.test(code)||!factor)return;
  await run(async()=>{const {error}=await client.auth.mfa.challengeAndVerify({factorId:factor.id,code});if(error)throw error;if(live.current){setFactor(null);onVerified()}});
 }
 return <div className="grid gap-4">
  <ShieldCheck size={28} className="mx-auto text-primary" aria-hidden="true"/>
  <h2 className="auth-heading text-center">{s("Secure administrative access","Protege el acceso administrativo")}</h2>
  <p className="auth-caption text-center">{s("Set up an authenticator to access the administration console. No personal onboarding is required.","Configura un autenticador para acceder a la administración. No necesitas completar el onboarding personal.")}</p>
  <Button disabled={busy} aria-disabled={Boolean(factor)||undefined} onClick={()=>{if(!factor)enroll()}}>{s("Add authenticator","Añadir autenticador")}</Button>
  <MfaEnrollmentDialog admin factor={factor} busy={busy} error={error} onVerify={verify} onCancel={()=>run(async()=>{const {error}=await client.auth.mfa.unenroll({factorId:factor.id});if(error)throw error;if(live.current)setFactor(null)})}/>
  {!factor&&error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  <Button variant="link" disabled={busy} onClick={onSignOut}>{s("Sign out","Cerrar sesión")}</Button>
 </div>
}
