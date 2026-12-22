"use client";
import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {usePreferences} from "@/components/preferences";
import {callVaultReset,validConfirmation} from "@/lib/vault-reset";

/** For an owner who lost both the passphrase and the recovery key. */
export default function VaultReset({client,onReset,onBack}){
 const {language}=usePreferences(),es=language==="es",say=(en,esText)=>es?esText:en;
 const [view,setView]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const explain=code=>code==="reauthentication_needed"?say("Sign out, sign in again and retry within five minutes.","Cierra sesión, vuelve a entrar e inténtalo en los siguientes cinco minutos."):code==="limited"?say("Too many requests this week. Write to support@melior.live.","Demasiadas solicitudes esta semana. Escribe a support@melior.live."):say("Could not complete the request. Try again later.","No se pudo completar. Intenta más tarde.");
 async function run(action){
  setBusy(true);setError("");
  try{await action()}catch(e){setError(explain(e.code))}finally{setBusy(false)}
 }
 useEffect(()=>{let live=true;callVaultReset(client,"GET").then(v=>{if(live)setView(v)}).catch(()=>{if(live){setView({status:"none"});setError(say("Could not check your request.","No se pudo revisar tu solicitud."))}});return()=>{live=false}},[client]);
 const when=iso=>new Date(iso).toLocaleString(es?"es-MX":"en-US",{dateStyle:"long",timeStyle:"short"});
 const status=view?.status;
 return <div className="grid gap-4">
  <h2 className="auth-heading text-center">{say("Start over","Empezar de cero")}</h2>
  <p className="auth-caption text-center text-muted-foreground">{say("Without your passphrase or recovery key nobody can read your data, including us. A reset gives you an empty vault.","Sin tu frase ni tu clave de recuperación nadie puede leer tus datos, tampoco nosotros. Reiniciar te deja una bóveda vacía.")}</p>
  {!view&&<p role="status" className="text-center text-sm">{say("Checking…","Revisando…")}</p>}
  {status==="none"&&<Button disabled={busy} onClick={()=>run(async()=>{const next=await callVaultReset(client,"POST");setView(next);if(!next.notified)setError(say("Request saved, but the notice failed. Write to support@melior.live.","Solicitud guardada, pero falló el aviso. Escribe a support@melior.live."))})}>{say("Ask for help","Pedir ayuda")}</Button>}
  {status==="requested"&&<p role="status" className="text-sm">{say("Request received. We will email your registered address; reply to it so we can confirm it is you.","Recibimos tu solicitud. Te escribiremos a tu correo registrado; responde para confirmar que eres tú.")}</p>}
  {status==="waiting"&&<p role="status" className="text-sm">{say("Approved. You can reset from ","Aprobada. Podrás reiniciar a partir del ")+when(view.availableAt)+"."}</p>}
  {status==="ready"&&<form className="grid gap-3" onSubmit={e=>{e.preventDefault();const confirm=String(new FormData(e.currentTarget).get("confirm")||"");if(!validConfirmation(confirm)){setError(say("Type START OVER to confirm.","Escribe EMPEZAR DE CERO para confirmar."));return}run(async()=>{await callVaultReset(client,"PUT",{confirm});await onReset()})}}>
   <label className="grid gap-1.5 text-sm">{say("Type START OVER to confirm","Escribe EMPEZAR DE CERO para confirmar")}<Input name="confirm" required autoComplete="off"/></label>
   <Button type="submit" variant="destructive" disabled={busy}>{say("Reset my vault","Reiniciar mi bóveda")}</Button>
  </form>}
  {["requested","waiting","ready"].includes(status)&&<Button variant="outline" disabled={busy} onClick={()=>run(async()=>setView(await callVaultReset(client,"DELETE")))}>{say("Cancel request","Cancelar solicitud")}</Button>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  <Button variant="ghost" disabled={busy} onClick={onBack}>{say("Back to unlock","Volver a desbloquear")}</Button>
 </div>
}
