// The reasons offered when a habit is picked back up, shared by the app and the landing sample. Text is [en, es].
export const REASONS=["time","energy","distraction","family","stress","grief","lonely","adrift","unknown"];
// Days like these are never framed as a failure: no questions about control, no chart, no stumble.
export const SENSITIVE=["grief","lonely","adrift"];
export const SENSITIVE_COPY={
 grief:["I'm so sorry. You don't have to prove anything today.","Lo siento mucho. Hoy no tienes que demostrar nada."],
 lonely:["Thanks for saying it. If you can, message someone you trust.","Gracias por decirlo. Si puedes, escríbele a alguien de confianza."],
 adrift:["You don't need to solve it today.","No hace falta resolverlo hoy."]
};
export const TINY_STEP=["Just start, two minutes","Solo empezar, dos minutos"];
export const SUPPORT_NOTE=["If it gets to be too much, free support is available.","Si se vuelve demasiado, hay personas que escuchan gratis."];
// A short version or a reminder time is not a task of its own: only words the person chose become the title.
const GENERIC=/^(Short version: |Versión corta: |Reminder at |Aviso a las )/;
export const ownStep=log=>log?.status==="missed"&&log.next&&!GENERIC.test(log.next)?log.next:"";
