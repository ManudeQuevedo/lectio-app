// Optional context, with no saved emotional answers, diagnosis or clinical score.
export const ROLES=["work","home","between-jobs","study","retired","other"];
export const PARENT_CHOICES=["yes","no","private"];
export const MARITAL_CHOICES=["single","married","union","divorced","widowed","private"];
// Partner-related prompts only make sense for someone who said they have a partner, and only after the context was explicitly accepted.
export const hasPartnerContext=ctx=>ctx?.consent===true&&["married","union"].includes(ctx.maritalStatus);
export const MODES=["normal","gentle"];
export const MOODS=["fulfilled","mixed","strained","low","private"];
export const CONTEXT_ACTIONS={
 parent:{title:["Connection at home","Conexión en familia"],prompt:["Share a distraction-free moment with your child, if possible.","Comparte un momento sin distracciones con tu hijo o hija, si es posible."],action:"connection"},
 work:{title:["Room for yourself","Tiempo para ti"],prompt:["Choose one achievable priority and a short break for yourself.","Elige una prioridad alcanzable y una pausa breve para ti."],action:"focus"},
 home:{title:["Your own space","Tu propio espacio"],prompt:["Set aside a moment for yourself, separate from household responsibilities.","Reserva un momento para ti, fuera de las responsabilidades del hogar."],action:"journal"},
 "between-jobs":{title:["One step forward","Un paso hacia adelante"],prompt:["Choose one small step within your control, without measuring your worth by employment.","Elige un paso pequeño que dependa de ti, sin medir tu valor por el empleo."],action:"focus"},
 study:{title:["Learn with intention","Aprende con intención"],prompt:["Capture one idea and decide how you could apply it.","Registra una idea y decide cómo podrías aplicarla."],action:"knowledge"},
 retired:{title:["What matters now","Lo que importa ahora"],prompt:["Make time for an activity or connection that feels meaningful.","Haz espacio para una actividad o conexión significativa."],action:"focus"},
 other:{title:["A moment of intention","Un momento de intención"],prompt:["Choose something small that feels meaningful today.","Elige algo pequeño que tenga sentido hoy."],action:"focus"}
};
export function validLifeContext(v){
 if(v===undefined||v===null)return true;
 return !!v&&v.version===1&&v.consent===true&&PARENT_CHOICES.includes(v.parent)&&(v.maritalStatus===undefined||MARITAL_CHOICES.includes(v.maritalStatus))&&Array.isArray(v.roles)&&v.roles.length<=ROLES.length&&new Set(v.roles).size===v.roles.length&&v.roles.every(r=>ROLES.includes(r))&&MODES.includes(v.mode)&&Object.keys(v).every(k=>["version","consent","parent","maritalStatus","roles","mode"].includes(k));
}
export function contextFor({parent,maritalStatus="private",roles,mode,consent}){
 if(!consent)return null;
 const v={version:1,consent:true,parent,...(maritalStatus&&maritalStatus!=="private"?{maritalStatus}:{}),roles:[...roles],mode};
 if(!validLifeContext(v))throw Error("Invalid life context");
 return v;
}
export function checkInGuidance(moods,signals){
 // This is an invitation to seek support, not a screening result or diagnosis.
 return Object.values(moods||{}).some(v=>v==="low")||signals==="persistent"||signals==="difficult";
}
export function contextActions(ctx){
 if(!ctx||!validLifeContext(ctx))return [];
 if(ctx.mode==="gentle")return [{title:["A little space for you","Un pequeño espacio para ti"],prompt:["You don't need to achieve anything today to deserve care. Write what you feel, or simply take a pause.","No necesitas lograr nada hoy para merecer cuidado. Escribe lo que sientes o simplemente haz una pausa."],action:"journal"}];
 return [...(ctx.parent==="yes"?["parent"]:[]),...ctx.roles].slice(0,2).map(r=>CONTEXT_ACTIONS[r]);
}
