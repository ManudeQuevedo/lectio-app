import {localDay} from "./growth.js";
// "How are you feeling?": one action for the state, one alternative. Not a diagnosis or a score.
// Mirrors Core/CheckIn.swift in melior-ios. Text is [en, es].
export const MOODS={
 anxious:["Anxious","Ansioso"],angry:["Angry","Enojado"],overwhelmed:["Overwhelmed","Abrumado"],
 sad:["Sad","Triste"],drained:["No energy","Sin energía"],good:["Good","Bien"]
};
export const ACTIONS={
 breathe:{seconds:120,title:["Breathe out slowly","Exhala despacio"],text:["Breathe in through your nose, take one more short sip of air, then let it out slowly. Stop if you feel dizzy.","Inhala por la nariz, toma un poco más de aire y suéltalo despacio. Para si te mareas."]},
 ground:{title:["Come back to where you are","Vuelve a donde estás"],text:["Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell and 1 you taste.","Nombra 5 cosas que ves, 4 que puedes tocar, 3 que oyes, 2 que hueles y 1 que saboreas."]},
 walk:{seconds:300,title:["Step away and walk","Aléjate y camina"],text:["Five minutes. Don't reply to anyone yet.","Cinco minutos. Todavía no le respondas a nadie."]},
 write:{open:"vent",title:["Write what you would say","Escribe lo que dirías"],text:["Say it in writing first. Then decide what is worth saying calmly.","Dilo primero por escrito. Luego decide qué vale la pena decir con calma."]},
 dump:{notes:true,title:["Empty your head","Vacía la cabeza"],text:["List what is going around. Then pick one step that takes two minutes. This list is not saved.","Anota lo que te da vueltas. Luego elige un paso de dos minutos. Esta lista no se guarda."]},
 tomorrow:{notes:true,title:["Leave tomorrow written down","Deja apuntado mañana"],text:["Write what is pending so you don't have to hold it tonight. This list is not saved; copy it if you need it.","Escribe lo pendiente para no cargarlo esta noche. Esta lista no se guarda; cópiala si la necesitas."]},
 simplify:{open:"simplify",title:["Make today smaller","Haz el día más pequeño"],text:["Leave only your one habit on screen. The rest can wait.","Deja en pantalla solo tu hábito. Lo demás puede esperar."]},
 activity:{title:["One small thing you enjoy","Algo pequeño que te guste"],text:["A song, a shower, the sun, a page. Do it even if you don't feel like it yet.","Una canción, un baño, el sol, una página. Hazlo aunque todavía no tengas ganas."]},
 reach:{title:["Message someone","Escríbele a alguien"],text:["Someone you trust. It can be just: “Got a minute?”","Alguien de confianza. Puede ser solo: “¿Tienes un minuto?”"]},
 basics:{seconds:300,title:["Water and light","Agua y luz"],text:["Drink water, look for daylight and move a little.","Toma agua, busca luz de día y muévete un poco."]},
 rest:{title:["Rest, without guilt","Descansa sin culpa"],text:["Resting on purpose is not failing.","Descansar a propósito no es fallar."]},
 habit:{title:["Use it on your habit","Aprovéchalo en tu hábito"],text:["A good moment for your one thing today.","Buen momento para tu cosa de hoy."]},
 noted:{open:"journal",title:["Note what helped","Anota qué ayudó"],text:["So you can come back to it on a harder day.","Para volver a eso en un día más difícil."]}
};
const DAY={anxious:["breathe","ground"],angry:["walk","write"],overwhelmed:["dump","simplify"],sad:["activity","reach"],drained:["basics","rest"],good:["habit","noted"]};
// At night only things that lower the pace.
const NIGHT={anxious:["breathe","ground"],angry:["breathe","write"],overwhelmed:["tomorrow","breathe"],sad:["reach","write"],drained:["rest","breathe"],good:["noted","tomorrow"]};
export const isNight=hour=>hour>=21||hour<5;
export const actionsFor=(mood,hour)=>(isNight(hour)?NIGHT:DAY)[mood]||[];

// History is kept only after consent, inside the encrypted workspace.
export const HARD=["anxious","angry","overwhelmed","sad"];
export const AFTER=["better","same","worse"];
const MAX_ENTRIES=2000;
const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T12:00:00Z"));
export const moodsOf=s=>({consent:"",entries:[],...(s.moods||{})});
export const validMoods=v=>v===undefined||Boolean(v&&typeof v==="object"&&!Array.isArray(v)&&(v.consent===""||day(v.consent))&&Array.isArray(v.entries)&&v.entries.length<=MAX_ENTRIES&&v.entries.every(x=>x&&typeof x.id==="string"&&x.id&&day(x.date)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)&&Object.hasOwn(MOODS,x.mood)&&(x.after===""||AFTER.includes(x.after)))&&new Set(v.entries.map(x=>x.id)).size===v.entries.length);
export const acceptMoods=(s,date=localDay())=>({...s,moods:{...moodsOf(s),consent:date}});
export function addMood(s,{id=crypto.randomUUID(),mood,date=localDay(),time,after=""}){
 const v=moodsOf(s);
 if(!v.consent)return s;
 const next={...v,entries:[...v.entries.filter(x=>x.id!==id),{id,date,time,mood,after}].slice(-MAX_ENTRIES)};
 if(!validMoods(next))throw Error("Invalid entry.");
 return {...s,moods:next};
}
// Withdrawing consent deletes the history with it.
export const clearMoods=s=>({...s,moods:{consent:"",entries:[]}});
export function hardDays(s,date=localDay()){
 const from=new Date(date+"T12:00:00Z");from.setUTCDate(from.getUTCDate()-13);
 const start=from.toISOString().slice(0,10);
 return new Set(moodsOf(s).entries.filter(x=>x.date>=start&&x.date<=date&&HARD.includes(x.mood)).map(x=>x.date)).size;
}
// Five difficult days in two weeks: an invitation to seek support, not a result.
export const suggestsSupport=(s,date)=>hardDays(s,date)>=5;
