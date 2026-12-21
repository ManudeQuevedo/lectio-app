"use client";
import {useEffect,useRef,useState} from "react";
import {ShieldCheck} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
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
 async function verify(e){
  e.preventDefault();const code=String(new FormData(e.currentTarget).get("code")||"").trim();
  if(!/^\d{6}$/.test(code)||!factor)return;
  await run(async()=>{const {error}=await client.auth.mfa.challengeAndVerify({factorId:factor.id,code});if(error)throw error;if(live.current){setFactor(null);onVerified()}});
 }
 return <div className="grid gap-4">
  <ShieldCheck size={28} className="mx-auto text-primary" aria-hidden="true"/>
  <h2 className="auth-heading text-center">{s("Secure administrative access","Protege el acceso administrativo")}</h2>
  <p className="auth-caption text-center">{s("Set up an authenticator to access the administration console. No personal onboarding is required.","Configura un autenticador para acceder a la administración. No necesitas completar el onboarding personal.")}</p>
  {!factor?<Button disabled={busy} onClick={enroll}>{s("Add authenticator","Añadir autenticador")}</Button>:<form className="grid gap-4" onSubmit={verify}>
   <p className="text-sm">{s("Scan the QR code with your authenticator app.","Escanea el código QR con tu aplicación autenticadora.")}</p>
   <img className="mx-auto size-44 bg-white p-2" src={factor.totp.qr_code} alt={s("Authenticator setup QR","QR para configurar autenticador")}/>
   <details className="text-xs"><summary>{s("Manual setup key","Clave de configuración manual")}</summary><p className="mt-2 break-all font-mono">{factor.totp.secret}</p></details>
   <label className="grid gap-2 text-sm">{s("Verification code","Código de verificación")}<Input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code"/></label>
   <Button type="submit" disabled={busy}>{s("Verify and continue","Verificar y continuar")}</Button>
   <Button type="button" variant="outline" disabled={busy} onClick={()=>run(async()=>{const {error}=await client.auth.mfa.unenroll({factorId:factor.id});if(error)throw error;if(live.current)setFactor(null)})}>{s("Cancel setup","Cancelar configuración")}</Button>
  </form>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  <Button variant="link" disabled={busy} onClick={onSignOut}>{s("Sign out","Cerrar sesión")}</Button>
 </div>
}
