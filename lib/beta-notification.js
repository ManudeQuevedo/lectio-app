import { BETA_ADMIN_EMAIL } from "./beta-admin.js";
import { logResendIssue } from "./resend-log.js";
import { emailShell, paragraph, small, button } from "./email-layout.js";

export function betaAdminEmail(origin) {
 const link = new URL("/admin#beta-admin-title", origin).href;
 return {
  from: "Melior <support@melior.live>",
  to: [BETA_ADMIN_EMAIL],
  subject: "Melior · Nueva solicitud de acceso a la beta",
  text: "Una persona ha confirmado su correo y solicita acceso a Melior. Revisa, aprueba o rechaza su solicitud en el panel de administración: " + link + "\nNecesitas iniciar sesión con tu cuenta de administrador.",
  html: emailShell({lang:"es",subject:"Melior · Nueva solicitud de acceso a la beta",preheader:"Una persona confirmó su correo y espera tu revisión.",kicker:"Panel de administración",heading:"Alguien quiere comenzar.",body:paragraph("Una persona ha confirmado su correo y solicita un lugar en la beta de Melior.")+paragraph("Revisa la solicitud y decide si deseas aprobarla o rechazarla desde el panel de administración.")+button(link,"Revisar solicitudes")+small("Por seguridad, necesitas iniciar sesión con tu cuenta de administrador. Este enlace no concede acceso ni ejecuta ninguna acción automáticamente."),showHelp:false})
 };
}

// One successful verification owns the notification; retries reuse the same key.
export async function notifyBetaAdmin({ origin, eventHash, apiKey, send = fetch, pause = ms => new Promise(resolve => setTimeout(resolve, ms)) }) {
 if (!apiKey) { logResendIssue("Admin notification skipped: missing RESEND_API_KEY", {missingKey:true}); return false; }
 const payload = JSON.stringify(betaAdminEmail(origin));
 const headers = { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": "melior-beta-admin-" + eventHash };
 for (let attempt = 0; attempt < 2; attempt++) {
  try {
   const result = await send("https://api.resend.com/emails", {method:"POST",headers,body:payload,signal:AbortSignal.timeout(5000)});
   if (result.ok) return true;
   logResendIssue("Admin notification Resend error", {status:result.status});
   if (result.status !== 429 && result.status < 500) return false;
  } catch { logResendIssue("Admin notification network error", {reason:"network"}); }
  if (attempt === 0) await pause(1000);
 }
 return false;
}

export async function verifyAndNotifyBeta(admin, hash, notify) {
 const {data,error} = await admin.rpc("melior_beta_verify",{p_hash:hash});
 if (error) return {ok:false,status:503};
 if (data !== true) return {ok:false,status:400};
 // Never undo or misreport a successful verification because an internal email failed.
 try {
  if (!await notify(hash)) console.warn("[melior-beta] Admin notification failed; request remains in review queue.");
 } catch { console.warn("[melior-beta] Admin notification failed; request remains in review queue."); }
 return {ok:true,status:200};
}
