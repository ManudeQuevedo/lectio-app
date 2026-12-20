import {normalizeUsername,validUsername} from "./account.js";
export const INTRO_STATES=["pending","completed","skipped"];
export function validWelcomeState(s){
 return (s.registrationReady===undefined||s.registrationReady===true)&&
  (s.welcomeIntro===undefined||INTRO_STATES.includes(s.welcomeIntro)&&s.onboarding?.status==="complete");
}
export const registrationNeeded=s=>s?.onboarding?.status==="pending"&&s.registrationReady!==true;
export const introNeeded=s=>s?.onboarding?.status==="complete"&&s.welcomeIntro==="pending";
export function registrationIdentity(name,username){
 const fullName=typeof name==="string"?name.trim().replace(/\s+/gu," "):"";
 const handle=normalizeUsername(username);
 if(!fullName||fullName.length>100||/[\u0000-\u001f\u007f]/u.test(fullName)||!validUsername(handle))throw Error("invalid_identity");
 return {fullName,username:handle};
}
export async function readRegistrationUsername(client,userId){
 const {data,error}=await client.from("lectio_profiles").select("username").eq("user_id",userId).maybeSingle();
 if(error)throw error;
 return data?.username||"";
}
export async function saveRegistrationIdentity(client,userId,name,username){
 const identity=registrationIdentity(name,username);
 // Existing account-scoped RLS and the unique index are authoritative. No public availability lookup.
 const {error}=await client.from("lectio_profiles").upsert({user_id:userId,username:identity.username},{onConflict:"user_id"});
 if(error)throw error;
 const {error:nameError}=await client.auth.updateUser({data:{full_name:identity.fullName}});
 if(nameError)throw nameError;
 return identity;
}
export function beginIntroduction(s,profile){
 return {...s,onboarding:profile,welcomeIntro:s.welcomeIntro||"pending"};
}
export function finishIntroduction(s,outcome){
 if(!introNeeded(s)||!["completed","skipped"].includes(outcome))return s;
 return {...s,welcomeIntro:outcome};
}
export function welcomeTitle(language,gender,username){
 const name=username? ", "+username:"";
 return language==="en"?"Welcome"+name:gender==="woman"?"Bienvenida"+name:gender==="man"?"Bienvenido"+name:"Te damos la bienvenida"+name;
}
// Original editorial script; bilingual, no external service or generated personal analysis.
export const WELCOME_SCENES=[
 {seconds:9,title:["Thank you for being here.","Gracias por estar aquí."],body:["Taking a moment for yourself is already a meaningful choice. This space is yours.","Dedicarte un momento ya es una decisión significativa. Este espacio es tuyo."]},
 {seconds:12,title:["Life is not always orderly.","La vida no siempre está en orden."],body:["Family, work, loss, uncertainty and exhaustion can change our plans. Melior was born from the need to find direction without demanding perfection.","La familia, el trabajo, las pérdidas, la incertidumbre y el cansancio pueden cambiar nuestros planes. Melior nació de la necesidad de encontrar rumbo sin exigir perfección."]},
 {seconds:11,title:["Choose what is within your reach.","Elige lo que está a tu alcance."],body:["You cannot control every circumstance. You can examine your judgments, choose a meaningful action and ask for help when you need it.","No puedes controlar todas las circunstancias. Puedes examinar tus juicios, elegir una acción con sentido y pedir ayuda cuando lo necesites."]},
 {seconds:13,title:["Make room for what matters.","Haz espacio para lo que importa."],body:["Build habits and flexible rituals. Read and turn knowledge into practice. Care for your wellbeing, organize your life areas and write honestly in your private journal.","Construye hábitos y rituales flexibles. Lee y lleva el conocimiento a la práctica. Cuida tu bienestar, organiza tus áreas de vida y escribe con honestidad en tu diario privado."]},
 {seconds:11,title:["Your progress is not your worth.","Tu progreso no es tu valor."],body:["Record what actually happened. Difficult days are not a verdict on your character. You can simplify, rest or begin again.","Registra lo que realmente ocurrió. Los días difíciles no son un veredicto sobre tu carácter. Puedes simplificar, descansar o volver a empezar."]},
 {seconds:14,title:["Your reflection belongs to you.","Tu reflexión te pertenece."],body:["Melior does not use AI to interpret your life or tell you who to become. Self-knowledge takes your own attention, effort and reflection. We offer structure, not someone else's answers.","Melior no usa IA para interpretar tu vida ni decirte quién debes ser. El autoconocimiento requiere tu propia atención, esfuerzo y reflexión. Ofrecemos estructura, no respuestas ajenas."]},
 {seconds:12,title:["Start where you are.","Empieza donde estás."],body:["This is a tool, not therapy or a substitute for professional support. There is no perfect version of you to reach today. Thank you for giving Melior a chance.","Es una herramienta, no terapia ni un sustituto del apoyo profesional. Hoy no tienes que alcanzar una versión perfecta de ti. Gracias por darle una oportunidad a Melior."]}
];
export const WELCOME_SECONDS=WELCOME_SCENES.reduce((n,s)=>n+s.seconds,0);
export function welcomeSceneAt(seconds){
 let start=0;const time=Math.min(WELCOME_SECONDS,Math.max(0,Number.isFinite(seconds)?seconds:0));
 for(let i=0;i<WELCOME_SCENES.length;i++){const scene=WELCOME_SCENES[i],end=start+scene.seconds;if(time<end||i===WELCOME_SCENES.length-1)return {scene,index:i,elapsed:time-start,progress:(time-start)/scene.seconds};start=end}
}
