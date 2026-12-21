"use client";
import {cloneElement,useEffect,useId,useRef,useState} from "react";
import {ShieldCheck,Shield,UserRound,KeyRound,Mail,LogOut,BookOpen,Database} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input,Select} from "@/components/ui/input";
import {usePreferences} from "@/components/preferences";
import {useEntranceMotion} from "@/components/ui/motion";
import {normalizeUsername,validUsername,validTotp} from "@/lib/account";

function Label({children,label}){return <label className="grid gap-1.5 text-sm">{label}{children}</label>}
function useText(){const {language}=usePreferences();return (en,es)=>language==="es"?es:en}
const factorName=(f,txt)=>f.friendly_name||txt("Authenticator","Autenticador");
const ACCOUNT_TABS=["profile","account","security"];
/**
 * Settings are split into tabs so no section needs a long scroll. All panels
 * stay mounted (hidden when inactive) so in-progress forms such as an MFA
 * enrollment keep their state while the user switches tabs. The single
 * account element receives the active group via `section`.
 */
export function SettingsTabs({account,appearance,reading,data,onSignOut}){
 const txt=useText(),base=useId(),[tab,setTab]=useState(account?"profile":"appearance"),[lastAccount,setLastAccount]=useState("profile"),refs=useRef({});
 const tabs=[...(account?[["profile",txt("Profile","Perfil"),UserRound],["account",txt("Account","Cuenta"),Mail],["security",txt("Security","Seguridad"),ShieldCheck]]:[]),["appearance",txt("Appearance","Apariencia"),BookOpen],["reading",txt("Reading","Lectura"),BookOpen],["data",txt("Data","Datos"),Database]];
 const panelId=id=>base+"-panel-"+(ACCOUNT_TABS.includes(id)?"account":id),tabId=id=>base+"-tab-"+id;
 const select=id=>{setTab(id);if(ACCOUNT_TABS.includes(id))setLastAccount(id)};
 function onKeyDown(e){const i=tabs.findIndex(([id])=>id===tab);const n=e.key==="ArrowRight"?i+1:e.key==="ArrowLeft"?i-1:e.key==="Home"?0:e.key==="End"?tabs.length-1:null;if(n===null)return;e.preventDefault();const next=tabs[(n+tabs.length)%tabs.length][0];select(next);refs.current[next]?.focus()}
 const accountActive=ACCOUNT_TABS.includes(tab);
 const panelContent=useRef(null);
 useEntranceMotion(panelContent,tab,{kind:"panel",skipInitial:true});
 const panel=(id,active,children)=><div role="tabpanel" id={panelId(id)} aria-labelledby={tabId(active?tab:id==="account"?lastAccount:id)} hidden={!active} tabIndex={0} className="settings-panel grid gap-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">{children}</div>;
 return <div className="grid gap-5"><div role="tablist" aria-label={txt("Settings sections","Secciones de configuración")} onKeyDown={onKeyDown} className="settings-tabs -mx-5 -mt-5 flex gap-1 overflow-x-auto border-b border-border px-5 py-2.5 sm:-mx-6 sm:px-6">{tabs.map(([id,label,Icon])=><Button key={id} ref={el=>{refs.current[id]=el}} id={tabId(id)} role="tab" size="sm" variant={tab===id?"secondary":"ghost"} aria-selected={tab===id} aria-controls={panelId(id)} tabIndex={tab===id?0:-1} className="shrink-0" onClick={()=>select(id)}><Icon aria-hidden="true"/>{label}</Button>)}</div>
 <div ref={panelContent} className="grid gap-4">
 {account&&panel("account",accountActive,cloneElement(account,{section:accountActive?tab:lastAccount}))}
 {panel("appearance",tab==="appearance",appearance)}
 {panel("reading",tab==="reading",reading)}
 {panel("data",tab==="data",data)}</div>
 {onSignOut&&<div className="settings-mobile-signout border-t border-border pt-3 lg:hidden"><Button variant="ghost" className="w-full justify-start" onClick={onSignOut}><LogOut/>{txt("Sign out","Cerrar sesión")}</Button></div>}</div>
}
export function AccountSettings({client,user,features,section}){
 const txt=useText(),[username,setUsername]=useState(""),[profileReady,setProfileReady]=useState(false),[factors,setFactors]=useState([]),[factorsReady,setFactorsReady]=useState(false),[enrollment,setEnrollment]=useState(null),[nonceRequested,setNonceRequested]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[failed,setFailed]=useState(false);
 const lock=useRef(false);
 async function loadFactors(){const {data,error}=await client.auth.mfa.listFactors();if(error)throw error;setFactors(data.all||[]);setFactorsReady(true)}
 useEffect(()=>{let live=true;(async()=>{
  try{const {data,error}=await client.from("lectio_profiles").select("username").eq("user_id",user.id).maybeSingle();if(!live)return;if(!error){setUsername(data?.username||"");setProfileReady(true)}}catch{}
  try{const {data,error}=await client.auth.mfa.listFactors();if(live&&!error){setFactors(data.all||[]);setFactorsReady(true)}}catch{}
 })();return()=>{live=false}},[client,user.id]);
 async function run(action,success){
  if(lock.current)return;lock.current=true;setBusy(true);setMessage("");setFailed(false);
  try{await action();if(success)setMessage(success)}catch(e){setFailed(true);setMessage(e?.code==="23505"?txt("That username is not available.","Ese nombre de usuario no está disponible."):e?.code==="delete_reauth"?txt("Sign out and sign in again (including your authenticator if configured), then retry within five minutes.","Cierra sesión y vuelve a iniciarla (incluye el autenticador si está configurado); inténtalo de nuevo en cinco minutos."):e?.code==="reauthentication_needed"?txt("Request a verification code and try again.","Solicita un código de verificación e intenta nuevamente."):txt("Could not complete this change. Check the details and try again.","No se pudo completar el cambio. Revisa los datos e intenta de nuevo."))}finally{lock.current=false;setBusy(false)}
 }
 const submit=(action,success)=>e=>{e.preventDefault();const form=e.currentTarget,values=Object.fromEntries(new FormData(form));run(()=>action(values,form),success)};
 const verified=factors.filter(f=>f.status==="verified");
 // Presentation only: groups map to settings tabs; every form stays mounted.
 const hide=group=>Boolean(section)&&section!==group;
 return <div className="grid gap-4">
 <section className="settings-section" hidden={hide("profile")}><h3 className="settings-heading"><UserRound size={18}/>{txt("Profile","Perfil")}</h3>
 <form className="grid gap-3" onSubmit={submit(async(v)=>{const name=String(v.fullName).trim();if(!name||name.length>100)throw Error();const {error}=await client.auth.updateUser({data:{full_name:name}});if(error)throw error},txt("Profile updated.","Perfil actualizado."))}>
  <Label label={txt("Full name","Nombre completo")}><Input name="fullName" autoComplete="name" maxLength={100} required defaultValue={user.user_metadata?.full_name||user.user_metadata?.name||""}/></Label><Button disabled={busy} type="submit" variant="outline">{txt("Save name","Guardar nombre")}</Button>
 </form>
 <form className="mt-4 grid gap-3 border-t border-border pt-4" onSubmit={submit(async(v)=>{const next=normalizeUsername(v.username);if(!validUsername(next)||!profileReady)throw Error();const {error}=await client.from("lectio_profiles").upsert({user_id:user.id,username:next},{onConflict:"user_id"});if(error)throw error;setUsername(next)},txt("Username updated.","Nombre de usuario actualizado."))}>
  <Label label={txt("Username","Nombre de usuario")}><Input name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={e=>setUsername(e.target.value)} maxLength={30} minLength={3} pattern="[a-zA-Z0-9][a-zA-Z0-9_.\x2d]{2,29}" required disabled={!profileReady}/></Label>
  <p className="text-xs text-muted-foreground">{!profileReady?txt("Username setup is awaiting the database migration.","El nombre de usuario espera la migración de base de datos."):features?.usernameLogin?txt("Use 3–30 letters, numbers, dots, underscores or hyphens. You can sign in with this name.","Usa de 3 a 30 letras, números, puntos, guiones bajos o guiones. Puedes iniciar sesión con este nombre."):txt("3–30 letters, numbers, dots, underscores or hyphens. Username sign-in awaits server configuration.","De 3 a 30 letras, números, puntos, guiones bajos o guiones. El acceso con usuario espera configuración del servidor.")}</p>
  <Button disabled={busy||!profileReady} variant="outline" type="submit">{txt("Save username","Guardar usuario")}</Button>
 </form></section>
 <section className="settings-section" hidden={hide("account")}><h3 className="settings-heading"><Mail size={18}/>{txt("Email address","Correo electrónico")}</h3>
 <p className="break-all text-sm text-muted-foreground">{user.email||txt("No email set","Sin correo")}</p>
 <form className="mt-3 grid gap-3" onSubmit={submit(async(v,form)=>{const email=String(v.email).trim().toLowerCase();if(!email||email===user.email)throw Error();const {error}=await client.auth.updateUser({email},{emailRedirectTo:window.location.origin+"/"});if(error)throw error;form.reset()},txt("Check your inboxes to confirm the email change.","Revisa tus bandejas de entrada para confirmar el cambio de correo."))}>
  <Label label={txt("New email","Nuevo correo")}><Input name="email" type="email" autoComplete="email" required maxLength={254}/></Label><Button disabled={busy} variant="outline" type="submit">{txt("Request email change","Solicitar cambio de correo")}</Button>
 </form></section>
 <section className="settings-section" hidden={hide("security")}><h3 className="settings-heading"><KeyRound size={18}/>{txt("Password","Contraseña")}</h3>
 <form className="grid gap-3" onSubmit={submit(async(v,form)=>{if(v.password!==v.confirm||String(v.password).length<12)throw Error();const changes={password:String(v.password),...(v.current?{current_password:String(v.current)}:{}),...(v.nonce?{nonce:String(v.nonce).trim()}: {})};const {error}=await client.auth.updateUser(changes);if(error)throw error;form.reset();setNonceRequested(false)},txt("Password updated.","Contraseña actualizada."))}>
  <Label label={txt("Current password (if set)","Contraseña actual (si ya existe)")}><Input name="current" type="password" autoComplete="current-password"/></Label>
  <Label label={txt("New password","Nueva contraseña")}><Input name="password" type="password" minLength={12} maxLength={128} required autoComplete="new-password"/></Label>
  <Label label={txt("Confirm new password","Confirmar nueva contraseña")}><Input name="confirm" type="password" minLength={12} maxLength={128} required autoComplete="new-password"/></Label>
  {nonceRequested&&<Label label={txt("Verification code","Código de verificación")}><Input name="nonce" inputMode="numeric" autoComplete="one-time-code" required maxLength={12}/></Label>}
  <Button disabled={busy} variant="outline" type="button" onClick={()=>run(async()=>{const {error}=await client.auth.reauthenticate();if(error)throw error;setNonceRequested(true)},txt("Verification code requested.","Código de verificación solicitado."))}>{txt("Request verification code","Solicitar código de verificación")}</Button>
  <Button disabled={busy} type="submit">{txt("Change password","Cambiar contraseña")}</Button>
 </form></section>
 <section className="settings-section" hidden={hide("security")}><h3 className="settings-heading">{verified.length?<ShieldCheck size={18}/>:<Shield size={18}/>} {txt("Two-factor authentication","Autenticación en dos pasos")}</h3>
 <p className="mb-3 text-sm text-muted-foreground">{verified.length?txt("A second factor is configured.","Hay un segundo factor configurado."):txt("Protect your account with an authenticator app.","Protege tu cuenta con una aplicación de autenticación.")}</p>
 {!profileReady&&<p className="mb-3 text-xs text-muted-foreground">{txt("Activation requires the account security migration so that MFA is enforced on your data.","Para activarlo, aplica la migración de seguridad que protege tus datos con MFA.")}</p>}
 {factors.map(f=><div key={f.id} className="mb-2 flex flex-wrap items-center gap-2 border border-border p-3"><span className="min-w-0 flex-1 break-words text-sm">{factorName(f,txt)} <span className="block text-xs text-muted-foreground">{f.status==="verified"?txt("Verified","Verificado"):txt("Not verified","Sin verificar")}</span></span><Button variant="outline" size="sm" disabled={busy||Boolean(enrollment)} onClick={()=>{if(confirm(txt("Remove this authenticator?","¿Eliminar este autenticador?")))run(async()=>{const {error}=await client.auth.mfa.unenroll({factorId:f.id});if(error)throw error;await client.auth.refreshSession();await loadFactors()},txt("Authenticator removed.","Autenticador eliminado."))}}>{txt("Remove","Eliminar")}</Button></div>)}
 {!enrollment&&<Button variant="outline" disabled={busy||!profileReady||!factorsReady} onClick={()=>run(async()=>{const {data,error}=await client.auth.mfa.enroll({factorType:"totp",friendlyName:"Lectio "+new Date().toISOString().slice(0,19)});if(error)throw error;setEnrollment(data);await loadFactors()})}>{txt("Add authenticator","Añadir autenticador")}</Button>}
 {enrollment&&<form className="mt-4 grid gap-3" onSubmit={submit(async(v)=>{const code=String(v.code).trim();if(!validTotp(code))throw Error();const {error}=await client.auth.mfa.challengeAndVerify({factorId:enrollment.id,code});if(error)throw error;setEnrollment(null);await loadFactors()},txt("Two-factor authentication enabled.","Autenticación en dos pasos activada."))}>
 <p className="text-sm">{txt("Scan this QR code in your authenticator app, then enter its six-digit code.","Escanea el código QR con tu autenticador y escribe el código de seis dígitos.")}</p>
 {enrollment.totp?.qr_code&&<img className="mx-auto size-44 bg-white p-2" src={enrollment.totp.qr_code} alt={txt("Authenticator setup QR","QR para configurar autenticador")}/>}
 <details className="text-xs"><summary>{txt("Manual setup key","Clave de configuración manual")}</summary><p className="mt-2 break-all font-mono">{enrollment.totp?.secret}</p></details>
 <Label label={txt("Authenticator code","Código de autenticador")}><Input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></Label>
 <Button disabled={busy} type="submit">{txt("Verify and enable","Verificar y activar")}</Button>
 <Button disabled={busy} variant="ghost" onClick={()=>run(async()=>{const {error}=await client.auth.mfa.unenroll({factorId:enrollment.id});if(error)throw error;setEnrollment(null);await loadFactors()})}>{txt("Cancel setup","Cancelar configuración")}</Button>
 </form>}
 </section>
 <section className="danger-zone grid gap-3 rounded-[2px] border p-4" hidden={hide("account")}>
  <h3 className="danger-text text-sm font-semibold">{txt("Delete account","Eliminar mi cuenta")}</h3>
  <p className="text-xs leading-relaxed text-muted-foreground">{txt("Permanently delete your account, encrypted data, reflections and reminders. This cannot be undone.","Elimina permanentemente tu cuenta, datos cifrados, reflexiones y recordatorios. Esta acción no se puede deshacer.")}</p>
  <Button type="button" variant="destructive" size="sm" className="w-fit" disabled={busy} onClick={()=>{const typed=prompt(txt(`Type "${user.email}" to confirm permanent deletion:`,`Escribe "${user.email}" para confirmar la eliminación permanente:`));if(typed?.trim().toLowerCase()!==String(user.email||"").toLowerCase())return;run(async()=>{const {data}=await client.auth.getSession();const token=data?.session?.access_token;if(!token)throw Error();const res=await fetch("/api/account",{method:"DELETE",headers:{Authorization:"Bearer "+token}});if(!res.ok){const result=await res.json().catch(()=>({}));if(result.error==="reauthentication_needed")throw {code:"delete_reauth"};throw Error()}await client.auth.signOut({scope:"local"});location.reload()},txt("Account deleted.","Cuenta eliminada."))}}>{txt("Delete my account","Eliminar mi cuenta")}</Button>
 </section>
 {message&&<p role={failed?"alert":"status"} className="sticky bottom-0 border border-border bg-card p-3 text-sm">{message}</p>}
 </div>
}
export function MfaChallenge({client,factors,onVerified,onSignOut}){
 const txt=useText(),[id,setId]=useState(factors[0]?.id||""),[busy,setBusy]=useState(false),[error,setError]=useState("");const lock=useRef(false);
 async function verify(e){e.preventDefault();if(lock.current)return;const code=String(new FormData(e.currentTarget).get("code")||"").trim();if(!validTotp(code)||!id)return;lock.current=true;setBusy(true);setError("");try{const {error}=await client.auth.mfa.challengeAndVerify({factorId:id,code});if(error)throw error;onVerified()}catch{setError(txt("Invalid or expired code. Try again.","Código inválido o vencido. Intenta de nuevo."))}finally{lock.current=false;setBusy(false)}}
 return <><h2 className="auth-heading text-center">{txt("Verify your identity","Verifica tu identidad")}</h2><p className="mt-3 text-center text-sm text-muted-foreground">{txt("Enter the six-digit code from your authenticator app.","Introduce el código de seis dígitos de tu autenticador.")}</p>
 {factors.length?<form className="mt-5 grid gap-4" onSubmit={verify}>{factors.length>1&&<Label label={txt("Authenticator","Autenticador")}><Select value={id} onChange={e=>setId(e.target.value)}>{factors.map(f=><option key={f.id} value={f.id}>{factorName(f,txt)}</option>)}</Select></Label>}<Label label={txt("Verification code","Código de verificación")}><Input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required autoFocus/></Label><Button type="submit" disabled={busy}>{txt("Verify","Verificar")}</Button></form>:<p className="mt-4 text-sm" role="alert">{txt("No supported authenticator is available. Recover your account through your administrator.","No hay autenticador compatible. Recupera tu cuenta con el administrador.")}</p>}
 {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}<Button variant="link" className="mt-4 w-full" disabled={busy} onClick={onSignOut}>{txt("Sign out","Cerrar sesión")}</Button></>
}
