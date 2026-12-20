import {validWellbeing} from "./wellbeing.js";
export const GENDERS=["man","woman","other","prefer-not"];
export const PALETTE_NAMES={luminous:"Luminous Growth",jade:"Jade Stillness",mint:"Mint Horizon",sky:"Open Sky",gold:"Golden Hour",coral:"Coral Dawn",ocean:"Ocean Depth",rose:"Rose Bloom"};
export const PALETTE_LABELS={luminous:["Luminous Growth","Crecimiento luminoso"],jade:["Jade Stillness","Quietud de jade"],mint:["Mint Horizon","Horizonte menta"],sky:["Open Sky","Cielo abierto"],gold:["Golden Hour","Hora dorada"],coral:["Coral Dawn","Amanecer coral"],ocean:["Ocean Depth","Profundidad oceánica"],rose:["Rose Bloom","Floración rosa"]};
export const paletteLabel=(id,language="en")=>(PALETTE_LABELS[id]||[PALETTE_NAMES[id]||id,PALETTE_NAMES[id]||id])[language==="es"?1:0];
export const PALETTES=Object.keys(PALETTE_NAMES);
export const GOALS=["consistency","learning","resilience","boundaries","connection","gratitude"];
export const STRUGGLES=["starting","finishing","distraction","setbacks","approval","connection","time","none"];
export const CONDITIONS=["overwhelmed","steady","ready"];
export const defaultPalette=gender=>gender==="woman"?"rose":"luminous";
const struggleGoal={starting:"consistency",finishing:"consistency",distraction:"consistency",setbacks:"resilience",approval:"boundaries",connection:"connection",time:"consistency"};
export const PLANS={
 consistency:{title:["Build consistency","Construye constancia"],actions:[["Choose one two-minute habit.","Elige un hábito de dos minutos."],["Attach it to an existing routine.","Vincúlalo a una rutina existente."],["Review what made it easier this week.","Revisa qué lo hizo más fácil esta semana."]]},
 learning:{title:["Turn knowledge into action","Convierte conocimiento en acción"],actions:[["Read one page.","Lee una página."],["Write one insight in your own words.","Escribe una idea con tus propias palabras."],["Try one application this week.","Prueba una aplicación esta semana."]]},
 resilience:{title:["Learn to begin again","Aprende a empezar de nuevo"],actions:[["Name what was within your control.","Identifica qué estaba bajo tu control."],["Record one lesson from a setback.","Registra un aprendizaje de una dificultad."],["Choose the next smallest step.","Elige el siguiente paso más pequeño."]]},
 boundaries:{title:["Live by your values","Vive según tus valores"],actions:[["Pause before saying yes.","Haz una pausa antes de decir sí."],["Name a boundary that matters to you.","Identifica un límite importante para ti."],["Practice one honest response.","Practica una respuesta honesta."]]},
 connection:{title:["Be present with your people","Estar presente con los tuyos"],actions:[["Set aside a moment without distractions.","Reserva un momento sin distracciones."],["Listen without rushing to respond.","Escucha sin apresurarte a responder."],["Reflect on one meaningful connection.","Reflexiona sobre una conexión significativa."]]},
 gratitude:{title:["Notice what matters","Reconoce lo que importa"],actions:[["Name one thing you appreciate.","Nombra algo que agradeces."],["Write why it matters to you.","Escribe por qué te importa."],["Review one moment you want to remember.","Revisa un momento que quieras recordar."]]}
};
const listValid=(list,allowed,max)=>Array.isArray(list)&&list.length<=max&&new Set(list).size===list.length&&list.every(v=>allowed.includes(v));
export function recommend(goals,struggles,condition){
 const score=Object.fromEntries(GOALS.map(g=>[g,0]));
 goals.forEach(g=>score[g]+=3);
 struggles.forEach(s=>{if(struggleGoal[s])score[struggleGoal[s]]+=2});
 const plan=GOALS.reduce((best,g)=>score[g]>score[best]?g:best,GOALS[0]);
 return {plan,minutes:condition==="overwhelmed"?2:condition==="ready"?10:5};
}
export function validOnboarding(v){
 if(v===undefined)return true;
 if(!v||v.version!==1||!validWellbeing(v.wellbeing))return false;
 if(v.status==="pending")return true;
 if(v.status!=="complete"||!GENDERS.includes(v.gender)||!PALETTES.includes(v.palette)||!CONDITIONS.includes(v.condition)||!listValid(v.goals,GOALS,3)||!v.goals.length||!listValid(v.struggles,STRUGGLES,3)||(v.struggles.includes("none")&&v.struggles.length>1))return false;
 const result=recommend(v.goals,v.struggles,v.condition);
 return v.plan===result.plan&&v.minutes===result.minutes;
}
export function createOnboarding({gender,palette=defaultPalette(gender),goals,condition,struggles,wellbeing}){
 const v={version:1,status:"complete",gender,palette,goals:[...goals],condition,struggles:[...struggles],...recommend(goals,struggles,condition),...(wellbeing?{wellbeing}: {})};
 if(!validOnboarding(v))throw Error("Invalid onboarding");
 return v;
}
