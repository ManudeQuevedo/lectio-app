import {emailShell,paragraph,small,button} from "./email-layout.js";
import {ADMIN_EMAIL} from "./api-security.js";

const FROM="Melior <support@melior.live>";
const day=iso=>new Date(iso).toLocaleString("es-MX",{timeZone:"America/Mexico_City",dateStyle:"long",timeStyle:"short"})+" (CDMX)";

// The recipient's language is unknown at approval time, so owner emails carry both.
function ownerEmail(to,subject,es,en,origin){
 const link=new URL("/?auth=signin",origin).href;
 return {from:FROM,to:[to],subject:"Melior · "+subject,
  text:[...es,"",...en,"",link].join("\n"),
  html:emailShell({lang:"es",subject:"Melior · "+subject,preheader:es[0],kicker:"Seguridad de tu cuenta",heading:subject,
   body:es.map(paragraph).join("")+button(link,"Abrir Melior / Open Melior")+en.map(small).join("")})};
}
export function resetRequestedEmail({userEmail,origin}){
 const link=new URL("/admin",origin).href;
 return {from:FROM,to:[ADMIN_EMAIL],reply_to:userEmail,subject:"Melior · Solicitud para reiniciar una bóveda",
  text:`${userEmail} pide ayuda: perdió su frase de cifrado y su clave de recuperación.\n\n1. Responde a su correo registrado y espera su confirmación.\n2. Aprueba o rechaza en ${link}\n\nNo apruebes sin su respuesta.`,
  html:emailShell({lang:"es",subject:"Melior · Solicitud para reiniciar una bóveda",kicker:"Panel de administración",heading:"Alguien perdió su bóveda.",body:paragraph(userEmail+" perdió su frase de cifrado y su clave de recuperación.")+paragraph("Responde a su correo registrado y espera su confirmación antes de aprobar.")+button(link,"Revisar solicitud"),showHelp:false})};
}
export const resetApprovedEmail=({userEmail,origin,availableAt,expiresAt})=>ownerEmail(userEmail,"Reinicio de bóveda aprobado",
 [`Se aprobó reiniciar tu bóveda. Podrás hacerlo desde el ${day(availableAt)} y hasta el ${day(expiresAt)}.`,"Al reiniciar empiezas con una bóveda vacía.","Si no lo pediste, inicia sesión, cancela la solicitud desde la pantalla de desbloqueo, cambia tu contraseña y escríbenos."],
 ["Your vault reset was approved. After the waiting period you can start over with an empty vault.","If you did not ask for this, sign in, cancel the request on the unlock screen, change your password and contact us."],origin);
export const resetRejectedEmail=({userEmail,origin})=>ownerEmail(userEmail,"Solicitud de reinicio cerrada",
 ["No aprobamos el reinicio de tu bóveda. Tus datos siguen igual. Si necesitas ayuda, responde a este correo."],
 ["We did not approve your vault reset. Your data is unchanged. Reply to this email if you need help."],origin);
export const resetCompletedEmail=({userEmail,origin})=>ownerEmail(userEmail,"Tu bóveda se reinició",
 ["Tu bóveda se reinició. La anterior se conserva cifrada durante 30 días: si encuentras tu frase o tu clave, escríbenos para restaurarla.","Si no fuiste tú, escríbenos de inmediato."],
 ["Your vault was reset. The previous one is kept encrypted for 30 days: if you find your passphrase or key, contact us to restore it.","If this was not you, contact us now."],origin);
export const vaultRestoredEmail=({userEmail,origin})=>ownerEmail(userEmail,"Restauramos tu bóveda anterior",
 ["Restauramos tu bóveda anterior. Ábrela con la frase o la clave de recuperación de antes."],
 ["We restored your previous vault. Unlock it with your earlier passphrase or recovery key."],origin);

export async function sendVaultEmail(message,{apiKey=process.env.RESEND_API_KEY,send=fetch}={}){
 if(!apiKey)return false;
 try{return (await send("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify(message),signal:AbortSignal.timeout(6000)})).ok}
 catch{return false}
}
export const appOrigin=()=>new URL(process.env.MELIOR_BETA_ORIGIN||"https://melior.live").origin;
