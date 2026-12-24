"use client";
import {useRef,useState} from "react";
import {Lock} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {usePreferences} from "@/components/preferences";
import {readVault,updateVaultRecord} from "@/lib/vault";
import {changePassphrase,renewRecoveryKey} from "@/lib/vault-keys";
import {validPassphrase} from "@/lib/crypto";

/** Change the vault passphrase or issue a new recovery key. Needs one current secret. */
export default function VaultSecurity({client,user}){
 const {language}=usePreferences(),say=(en,es)=>language==="es"?es:en;
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[failed,setFailed]=useState(false),[recoveryKey,setRecoveryKey]=useState("");
 const lock=useRef(false);
 async function submit(e){
  e.preventDefault();if(lock.current)return;
  const form=e.currentTarget,values=new FormData(form),action=e.nativeEvent.submitter?.value;
  const secret=String(values.get("current")||""),next=String(values.get("next")||""),repeat=String(values.get("repeat")||"");
  const fail=text=>{setFailed(true);setMessage(text)};
  if(!secret)return fail(say("Enter your current passphrase or recovery key.","Escribe tu frase actual o tu clave de recuperación."));
  if(action==="passphrase"&&(!validPassphrase(next)||next!==repeat))return fail(say("Use at least 16 characters and repeat them exactly.","Usa al menos 16 caracteres y repítelos igual."));
  if(action==="recovery"&&!confirm(say("Your current recovery key will stop working. Continue?","Tu clave de recuperación actual dejará de funcionar. ¿Continuar?")))return;
  lock.current=true;setBusy(true);setMessage("");setFailed(false);
  try{
   const record=await readVault(client,user.id);
   if(!record)throw Error("No vault");
   if(action==="passphrase"){
    await updateVaultRecord(client,user.id,await changePassphrase(record,secret,next));
    setMessage(say("Passphrase changed.","Frase actualizada."));
   }else{
    const result=await renewRecoveryKey(record,secret);
    await updateVaultRecord(client,user.id,result.record);
    setRecoveryKey(result.recoveryKey);
   }
   form.reset();
  }catch(err){fail(err.code==="SECRET"?say("That passphrase or recovery key is not correct.","La frase o clave de recuperación no es correcta."):say("Could not update your vault. Try again.","No se pudo actualizar tu bóveda. Intenta de nuevo."))}
  finally{lock.current=false;setBusy(false)}
 }
 return <div className="grid gap-3">
  <h3 className="settings-heading"><Lock size={18}/>{say("Encryption vault","Bóveda cifrada")}</h3>
  {recoveryKey?<div className="grid gap-3">
   <p className="text-sm">{say("Save your new recovery key. It is shown only once.","Guarda tu nueva clave de recuperación. Solo se muestra una vez.")}</p>
   <div className="select-all break-all border border-border bg-muted p-3 text-center font-mono text-sm">{recoveryKey}</div>
   <Button type="button" onClick={()=>setRecoveryKey("")}>{say("I saved it","Ya la guardé")}</Button>
  </div>:<form className="grid gap-3" onSubmit={submit}>
   <label className="grid gap-1.5 text-sm">{say("Current passphrase or recovery key","Frase actual o clave de recuperación")}<Input name="current" type="password" autoComplete="off" maxLength={256}/></label>
   <label className="grid gap-1.5 text-sm">{say("New passphrase","Frase nueva")}<Input name="next" type="password" autoComplete="new-password" maxLength={256}/></label>
   <label className="grid gap-1.5 text-sm">{say("Repeat new passphrase","Repite la frase nueva")}<Input name="repeat" type="password" autoComplete="new-password" maxLength={256}/></label>
   <Button type="submit" value="passphrase" disabled={busy}>{say("Change passphrase","Cambiar frase")}</Button>
   <Button type="submit" value="recovery" variant="outline" disabled={busy}>{say("New recovery key","Nueva clave de recuperación")}</Button>
  </form>}
  {message&&<p role={failed?"alert":"status"} className="text-sm">{message}</p>}
 </div>
}
