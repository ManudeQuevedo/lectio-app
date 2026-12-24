import {PRICE_NOTE,RESPONSE_NOTE} from "./access.js";
export function betaRequestCopy(language="en"){
 const es=language==="es";
 return {
  skip:es?"Saltar al contenido principal":"Skip to main content",
  titleRequest:es?"Solicitar acceso a beta":"Request beta access",
  titleConfirm:es?"Confirma tu correo":"Confirm your email",
  titleRequested:es?"Revisa tu correo.":"Check your inbox.",
  titleVerified:es?"Ya estás en la lista.":"You’re on the list.",
  intro:es?"Melior está actualmente en desarrollo. Invitamos a las primeras personas a compartir su feedback honesto para mejorar la app antes de su lanzamiento al público.":"Melior is currently in development. We’re inviting early users to share honest feedback and help shape the app before its public launch.",
  formSupport:es?"Esta solicitud tiene dos pasos: después de enviar el formulario, confirma tu correo con el enlace que te enviamos. Tu solicitud de acceso se completa solo después de esa confirmación.":"This request has two steps: after you submit the form, confirm your email with the link we send. Your access request is complete only after that confirmation.",
  phraseNotice:es?"Si te invitamos, al entrar crearás una frase de acceso de 16 caracteres o más. Si pierdes la frase y tu clave de recuperación, no podemos recuperar tus datos.":"If we invite you, you’ll create a passphrase of 16 characters or more when you join. If you lose both the passphrase and your recovery key, we cannot recover your data.",
  thanks:es?`${PRICE_NOTE[1]} Los meses gratis son a cambio de tu feedback. ${RESPONSE_NOTE[1]}`:`${PRICE_NOTE[0]} The free months are in exchange for your feedback. ${RESPONSE_NOTE[0]}`,
  requested:es?"Si corresponde, recibirás un enlace de confirmación. Primero abre ese correo y confirma tu cuenta; tu solicitud de acceso se completa solo después de confirmar. Si no lo ves en un par de minutos, revisa la carpeta de spam o correo no deseado. Si ya habías pedido acceso, busca el correo anterior; si no llega, puedes pedir otro en 10 minutos.":"If eligible, you’ll receive a confirmation link. First open that email and confirm your account; your access request is complete only after you confirm. If you don’t see it in a couple of minutes, check your spam or junk folder. If you already requested access, look for the earlier email; if it doesn’t arrive, you can ask for another in 10 minutes.",
  requestedInbox:es?"Abre tu bandeja de entrada y confirma el correo para terminar esta solicitud.":"Open your inbox and confirm the email to finish this request.",
  verified:es?"El Equipo de Melior revisará tu solicitud y te responderá en 72 horas. Si se aprueba, recibirás una invitación personal.":"The Melior team will review your request and reply within 72 hours. If approved, you’ll receive a personal invitation.",
  emailLabel:es?"Correo electrónico":"Email address",
  captcha:es?"Verificación de seguridad":"Security verification",
  captchaError:es?"No se pudo cargar la verificación. Recarga la página o desactiva bloqueadores.":"Security verification could not load. Reload the page or disable blockers.",
  privacyLead:es?"Tu correo se usa únicamente para la solicitud de beta. ":"Your email is used only for the beta request. ",
  privacyLink:es?"Aviso de privacidad":"Privacy notice",
  sending:es?"Enviando…":"Sending…",
  confirmEmail:es?"Confirmar correo":"Confirm email",
  requestAccess:es?"Solicitar acceso":"Request access",
  verifyError:es?"El enlace puede ser inválido, haber caducado o ya haberse utilizado.":"This link may be invalid, expired or already used.",
  requestError:es?"No pudimos enviar la solicitud. Intenta más tarde.":"Unable to send the request. Try later.",
  unavailable:es?"Las solicitudes no están disponibles temporalmente.":"Requests are temporarily unavailable.",
  back:es?"Volver a Melior":"Back to Melior",
  openInbox:name=>es?`Abrir ${name}`:`Open ${name}`,
  openInboxHint:es?"Se abre en una pestaña nueva":"Opens in a new tab"
 };
}
