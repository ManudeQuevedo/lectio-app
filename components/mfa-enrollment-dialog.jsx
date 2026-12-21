"use client";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Modal} from "@/components/ui/modal";
import {usePreferences} from "@/components/preferences";
import {validTotp} from "@/lib/account";

// The enrollment secret stays in the caller's transient state. This shared
// dialog handles presentation only, not authorization or session changes.
export function MfaEnrollmentDialog({factor,busy,error,onVerify,onCancel,admin=false}){
 const {language}=usePreferences(),s=(en,es)=>language==="es"?es:en;
 const cancel=()=>{if(!busy&&factor)onCancel()};
 return <Modal open={Boolean(factor)} title={s("Set up two-factor authentication","Configura la autenticación en dos pasos")} onClose={cancel} closeDisabled={busy} closeLabel={s("Cancel setup","Cancelar configuración")} className="mfa-enrollment-modal" bodyClassName="mfa-enrollment-body">
  {factor&&<form key={factor.id} className="mfa-enrollment-form" aria-busy={busy} onSubmit={e=>{
   e.preventDefault();
   const code=String(new FormData(e.currentTarget).get("code")||"").trim();
   if(!busy&&validTotp(code))onVerify(code);
  }}>
   <p className="text-center text-sm text-muted-foreground">{s("Scan the QR code with your authenticator app, then enter its six-digit code.","Escanea el código QR con tu autenticador y escribe el código de seis dígitos.")}</p>
   {factor.totp?.qr_code&&<img className="mfa-enrollment-qr" src={factor.totp.qr_code} alt={s("Authenticator setup QR","QR para configurar autenticador")} draggable={false}/>}
   <label className="grid min-w-0 gap-1.5 text-sm">{s("Verification code","Código de verificación")}<Input className="min-w-0 text-center font-mono tracking-widest" name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" disabled={busy}/></label>
   {factor.totp?.secret&&<details className="mfa-enrollment-key text-xs"><summary>{s("Manual setup key","Clave de configuración manual")}</summary><p className="mt-2 font-mono">{factor.totp.secret}</p></details>}
   {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
   <Button type="submit" disabled={busy} className="w-full min-w-0 whitespace-normal">{busy?s("Please wait…","Espera un momento…"):admin?s("Verify and continue","Verificar y continuar"):s("Verify and enable","Verificar y activar")}</Button>
   <Button type="button" variant="ghost" disabled={busy} onClick={cancel} className="w-full min-w-0 whitespace-normal">{s("Cancel setup","Cancelar configuración")}</Button>
  </form>}
 </Modal>
}
