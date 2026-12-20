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
