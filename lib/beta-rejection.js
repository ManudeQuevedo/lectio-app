// Shared non-sensitive catalog. The server validates the submitted code and note.
export const BETA_REJECTION_REASONS = Object.freeze([
 {value:"capacity",label:"Capacidad de la beta alcanzada"},
 {value:"scope",label:"Fuera del alcance de esta fase de pruebas"},
 {value:"duplicate",label:"Solicitud duplicada"},
 {value:"abuse",label:"Señales de uso indebido o automatizado"},
 {value:"other",label:"Otro motivo"}
].map(Object.freeze));

export function validateBetaRejection(reason,note) {
 if(!BETA_REJECTION_REASONS.some(item=>item.value===reason))return null;
 if(note!==undefined&&typeof note!=="string")return null;
 const details=(note??"").trim();
 if(reason==="other"){
  if(!details||details.length>300)return null;
  return {reason,note:details};
 }
 if(details)return null;
 return {reason,note:null};
}

export function rejectionLabel(reason) {
 return BETA_REJECTION_REASONS.find(item=>item.value===reason)?.label || "Sin motivo registrado";
}

const COPY={
 capacity:{es:"En este momento no tenemos plazas disponibles en la beta. Queremos cuidar la experiencia de cada persona antes de ampliar el acceso.",en:"There are no available places in the beta right now. We want to care for each person's experience before expanding access."},
 scope:{es:"Esta fase de pruebas tiene un alcance limitado y tu solicitud no encaja con los criterios actuales. Esto no es un juicio sobre ti ni sobre tus objetivos.",en:"This testing phase has a limited scope and your request does not meet its current criteria. This is not a judgment of you or your goals."},
 duplicate:{es:"Ya existe una solicitud asociada a esta dirección. Para evitar registros duplicados, no podemos aprobar una segunda solicitud.",en:"A request already exists for this address. To avoid duplicate records, we cannot approve a second request."},
 abuse:{es:"No pudimos completar la revisión de tu solicitud conforme a nuestros criterios de seguridad y uso de la beta. Si crees que fue un error, puedes responder a este correo.",en:"We could not complete the review under our beta security and acceptable-use criteria. If you believe this was a mistake, you can reply to this email."}
};
export const canReconsiderRejection=reason=>["capacity","scope"].includes(reason);
export function rejectionMessage(reason,note,language){
 const es=language==="es",lang=es?"es":"en";
 const detail=reason==="other"?note:COPY[reason]?.[lang];
 if(!detail)return null;
 return {
  subject:es?"Melior · Sobre tu solicitud de acceso":"Melior · About your access request",
  title:es?"Gracias por querer empezar.":"Thank you for wanting to begin.",
  intro:es?"Gracias por tu interés en Melior. Por ahora, no podemos aprobar tu solicitud de acceso a la beta.":"Thank you for your interest in Melior. For now, we cannot approve your request to join the beta.",
  detail,
  closing:canReconsiderRejection(reason)?(es?"Si se abren nuevas plazas o cambia el alcance de la beta, podremos reconsiderar tu solicitud. Si prefieres no recibir seguimiento, responde a este mensaje.":"If places become available or the scope of the beta changes, we may reconsider your request. If you prefer not to receive a follow-up, reply to this message."):(es?"Si tienes preguntas, puedes responder a este correo. Gracias por tu comprensión.":"If you have questions, you can reply to this email. Thank you for understanding."),
  signature:es?"Con aprecio,\nEl equipo de Melior":"With care,\nThe Melior team"
 };
}
