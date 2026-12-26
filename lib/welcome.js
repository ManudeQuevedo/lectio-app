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
// Original editorial script, bilingual and pre-recorded with a synthetic voice; no generated personal analysis.
// `seconds` is [en, es] and matches public/audio/welcome/{en,es}-v3.mp3, which drives the player clock.
// `body` is the narration word for word. The screen shows only `title` and `cue`, which complement it and never repeat it.
// Illustrations mix life situations on purpose (alone, single parent, family) so no one household is the default.
export const WELCOME_SCENES=[
 {seconds:[16,18],image:"/welcome/scene-1-v1.webp",title:["Welcome","Bienvenida"],cue:["11:40 p.m. · Worry is an alarm left on","11:40 p. m. · La preocupación es una alarma encendida"],body:["Picture this night. Everyone is asleep, and you're still replaying what you said, what's left, what could go wrong. Nothing strange is happening to you: your mind is trying to protect you. It just hasn't learned to rest yet.","Imagina esta noche. Todos duermen, y tú sigues repasando lo que dijiste, lo que falta, lo que podría salir mal. No te pasa nada raro: tu mente está intentando protegerte, solo que todavía no sabe descansar."],
  captions:[["Picture this night.","Imagina esta noche.",0,0],["Everyone is asleep, and you're still replaying what you said,","Todos duermen, y tú sigues repasando lo que dijiste,",2,2.2],["what's left, what could go wrong.","lo que falta, lo que podría salir mal.",6,6.5],["Nothing strange is happening to you:","No te pasa nada raro:",8.8,9.9],["your mind is trying to protect you.","tu mente está intentando protegerte,",11,11.6],["It just hasn't learned to rest yet.","solo que todavía no sabe descansar.",13.3,14.1]]},
 {seconds:[20,22],image:"/welcome/scene-2-v1.webp",title:["7:15 a.m.","7:15 a. m."],cue:["Anger → guilt → repair","Enojo → culpa → reparación"],body:["And the next morning something spills, you're running late, and you snap at someone you love. Then comes that knot in your chest. That knot doesn't say you're a bad person. It says this relationship matters to you, and that you can still go back, apologize and repair.","Y a la mañana siguiente, algo se derrama, se hace tarde, y le hablas fuerte a alguien que quieres. Luego llega ese nudo en el pecho. Ese nudo no dice que seas una mala persona. Dice que esa relación te importa, y que todavía puedes volver, pedir perdón y reparar."],
  captions:[["And the next morning something spills, you're running late,","Y a la mañana siguiente, algo se derrama, se hace tarde,",0,0],["and you snap at someone you love.","y le hablas fuerte a alguien que quieres.",4.4,5],["Then comes that knot in your chest.","Luego llega ese nudo en el pecho.",6.5,7.9],["That knot doesn't say you're a bad person.","Ese nudo no dice que seas una mala persona.",9.2,10.6],["It says this relationship matters to you,","Dice que esa relación te importa,",12,13.9],["and that you can still go back, apologize and repair.","y que todavía puedes volver, pedir perdón y reparar.",14.6,16.5]]},
 {seconds:[18,18],image:"/welcome/scene-3-v1.webp",title:["Name it","Nombrar"],cue:["Fear · Tiredness · Sadness · Anger","Miedo · Cansancio · Tristeza · Enojo"],body:["Try something. Before you react, let your breath out slowly and ask yourself: what am I feeling? Putting a word on it often turns the volume down. Emotions are messages. Listen to them, without letting them take the wheel.","Prueba algo. Antes de reaccionar, suelta el aire despacio y pregúntate: ¿qué estoy sintiendo? Decirlo con una palabra suele bajarle el volumen. Las emociones son mensajes. Escúchalas, sin dejar que manejen por ti."],
  captions:[["Try something.","Prueba algo.",0,0],["Before you react, let your breath out slowly","Antes de reaccionar, suelta el aire despacio",1.9,1.6],["and ask yourself: what am I feeling?","y pregúntate: ¿qué estoy sintiendo?",3.4,6.3],["Putting a word on it often turns the volume down.","Decirlo con una palabra suele bajarle el volumen.",6.8,8],["Emotions are messages.","Las emociones son mensajes.",11.7,11.5],["Listen to them, without letting them take the wheel.","Escúchalas, sin dejar que manejen por ti.",13.8,13.8]]},
 {seconds:[20,20],image:"/welcome/scene-4-v2.webp",title:["Learning is repetition","Aprender es repetir"],cue:["Try → miss → adjust","Intento → error → ajuste"],body:["Something similar happens with anything new. At first it feels clumsy. You make mistakes, you want to quit, you think it isn't for you. But every attempt leaves a trace. You don't need to do it perfectly; you need to come back tomorrow, even for two minutes.","Con lo nuevo pasa algo parecido. Al principio se siente torpe. Te equivocas, quieres dejarlo, piensas que no es para ti. Pero cada intento deja una huella. No necesitas hacerlo perfecto; necesitas volver mañana, aunque sea dos minutos."],
  captions:[["Something similar happens with anything new.","Con lo nuevo pasa algo parecido.",0,0],["At first it feels clumsy.","Al principio se siente torpe.",3.6,2.9],["You make mistakes, you want to quit, you think it isn't for you.","Te equivocas, quieres dejarlo, piensas que no es para ti.",5.8,5.3],["But every attempt leaves a trace.","Pero cada intento deja una huella.",10.5,10],["You don't need to do it perfectly;","No necesitas hacerlo perfecto;",13.2,12.9],["you need to come back tomorrow, even for two minutes.","necesitas volver mañana, aunque sea dos minutos.",15.2,15.2]]},
 {seconds:[21,21],image:"/welcome/scene-5-v1.webp",title:["Support","Apoyo"],cue:["Someone you trust · Professional help · Emergency services","Alguien de confianza · Ayuda profesional · Emergencias"],body:["Some things weigh too much to carry alone. Write to someone you trust. This is enough: I'm not okay today, can you listen to me? And if the pain won't ease, or you're thinking about hurting yourself, reach out right now to a professional or to emergency services. You deserve company.","Hay cosas que pesan demasiado para cargarlas a solas. Escríbele a alguien de confianza. Basta con: hoy no estoy bien, ¿puedes escucharme? Y si el dolor no cede, o piensas en hacerte daño, busca ya a un profesional o a los servicios de emergencia. Mereces compañía."],
  captions:[["Some things weigh too much to carry alone.","Hay cosas que pesan demasiado para cargarlas a solas.",0,0],["Write to someone you trust.","Escríbele a alguien de confianza.",3.6,4.1],["This is enough: I'm not okay today, can you listen to me?","Basta con: hoy no estoy bien, ¿puedes escucharme?",5.6,6.4],["And if the pain won't ease, or you're thinking about hurting yourself,","Y si el dolor no cede, o piensas en hacerte daño,",10.2,10.4],["reach out right now to a professional or to emergency services.","busca ya a un profesional o a los servicios de emergencia.",14.1,14],["You deserve company.","Mereces compañía.",18.4,18]]},
 {seconds:[18,17],image:"/welcome/scene-6-v2.webp",title:["Meaning","Sentido de vida"],cue:["For whom? What for?","¿Para quién? ¿Para qué?"],body:["So what is all this effort for? Meaning rarely arrives as one big revelation. It shows up when you look after someone, when you finish something that was hard, when you act like the person you want to be, right in the middle of an ordinary day.","¿Y para qué tanto esfuerzo? El sentido casi nunca llega como una gran revelación. Aparece al cuidar a alguien, al terminar algo que te costó, al actuar como la persona que quieres ser, justo en un día cualquiera."],
  captions:[["So what is all this effort for?","¿Y para qué tanto esfuerzo?",0,0],["Meaning rarely arrives as one big revelation.","El sentido casi nunca llega como una gran revelación.",3,2.8],["It shows up when you look after someone,","Aparece al cuidar a alguien,",6.8,6.8],["when you finish something that was hard,","al terminar algo que te costó,",9.2,8.8],["when you act like the person you want to be,","al actuar como la persona que quieres ser,",11.3,10.9],["right in the middle of an ordinary day.","justo en un día cualquiera.",13.8,13.5]]},
 {seconds:[14,15],image:"/welcome/scene-7-v1.webp",title:["Setbacks","Las recaídas"],cue:["Self-compassion before self-criticism","Autocompasión antes que exigencia"],body:["You will lose the rhythm. For a week, maybe a month. When it happens, talk to yourself the way you'd talk to a good friend. No lectures. Pick the smallest step you can take today, and take it.","Vas a perder el ritmo. Una semana, quizá un mes. Cuando pase, háblate como le hablarías a un buen amigo. Sin sermones. Elige el paso más pequeño que puedas dar hoy, y dalo."],
  captions:[["You will lose the rhythm. For a week, maybe a month.","Vas a perder el ritmo. Una semana, quizá un mes.",0,0],["When it happens, talk to yourself","Cuando pase, háblate",4.7,4.8],["the way you'd talk to a good friend. No lectures.","como le hablarías a un buen amigo. Sin sermones.",5.8,5.8],["Pick the smallest step you can take today, and take it.","Elige el paso más pequeño que puedas dar hoy, y dalo.",10.1,10]]},
 {seconds:[20,22],image:"/welcome/scene-8-v1.webp",title:["Melior","Melior"],cue:["Private journal · Habits · Reading · Movement and rest","Diario privado · Hábitos · Lectura · Movimiento y descanso"],body:["That's what this space is for. To note what you live through, to practice, to care for your body, and to look calmly at what you learned. No artificial intelligence interprets your life here; the answers come from you. It isn't therapy. It's a place to begin, just as you are.","Para eso existe este espacio. Para anotar lo que vives, practicar, cuidar tu cuerpo y mirar con calma qué aprendiste. Aquí ninguna inteligencia artificial interpreta tu vida; las respuestas salen de ti. No es terapia. Es un lugar para empezar, tal como estás."],
  captions:[["That's what this space is for.","Para eso existe este espacio.",0,0],["To note what you live through, to practice,","Para anotar lo que vives, practicar,",2.5,2.9],["to care for your body, and to look calmly at what you learned.","cuidar tu cuerpo y mirar con calma qué aprendiste.",5.6,5.9],["No artificial intelligence interprets your life here;","Aquí ninguna inteligencia artificial interpreta tu vida;",9.7,10],["the answers come from you.","las respuestas salen de ti.",12.9,13.7],["It isn't therapy. It's a place to begin, just as you are.","No es terapia. Es un lugar para empezar, tal como estás.",14.9,16]]}
];
export const welcomeAudio=language=>"/audio/welcome/"+(language==="es"?"es":"en")+"-v3.mp3";
export const welcomeDuration=language=>WELCOME_SCENES.reduce((n,s)=>n+s.seconds[language==="es"?1:0],0);
export function welcomeSceneAt(seconds,language){
 const l=language==="es"?1:0,total=welcomeDuration(language);
 let start=0;const time=Math.min(total,Math.max(0,Number.isFinite(seconds)?seconds:0));
 for(let i=0;i<WELCOME_SCENES.length;i++){const scene=WELCOME_SCENES[i],length=scene.seconds[l],end=start+length;if(time<end||i===WELCOME_SCENES.length-1)return {scene,index:i,start,elapsed:time-start,progress:(time-start)/length};start=end}
}
// The subtitle for what is being said now. `captions` rows are [en, es, start_en, start_es], with starts in
// seconds into the scene, taken from the pauses in the recording. Audio and subtitle language may differ.
export function welcomeCaption(seconds,language,captionLanguage){
 const {scene,elapsed}=welcomeSceneAt(seconds,language),spoken=language==="es"?3:2;
 const row=scene.captions.findLast(r=>elapsed>=r[spoken])||scene.captions[0];
 return row[captionLanguage==="es"?1:0];
}
// Same point of the story in the other language: same scene, same fraction of it.
export function welcomePositionIn(seconds,from,to){
 const {index,progress}=welcomeSceneAt(seconds,from),l=to==="es"?1:0;
 return WELCOME_SCENES.slice(0,index).reduce((n,s)=>n+s.seconds[l],0)+progress*WELCOME_SCENES[index].seconds[l];
}
