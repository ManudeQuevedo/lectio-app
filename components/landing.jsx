"use client";
import {useEffect,useId,useRef,useState} from "react";
import {ChevronDown,ArrowRight,Laptop,ShieldCheck,HeartHandshake} from "@/components/icons";
import {PickUpIcon,OpenDayIcon,NotebookIcon,ReturnIcon,ThreeIcon,LockIcon,VaultIcon,KeyIcon,ShieldIcon} from "@/components/landing-icons";
import {useReveal} from "@/components/use-reveal";
import {usePreferences} from "@/components/preferences";
import ProductFilm from "@/components/product-film";
import {LaunchNav,LaunchFooter} from "@/components/launch-nav";
import {questions} from "@/lib/landing-faq";
const steps=[
 ["Choose something small","Elige algo pequeño","One page, five minutes, a glass of water.","Una página, cinco minutos, un vaso de agua."],
 ["Mark it each day","Márcalo cada día","Open it, tap “Done” and close it. Or rest today.","Abres, tocas “Hecho” y cierras. O descansas hoy."],
 ["Missed a day? Pick it back up","¿Fallaste? Retoma","Melior asks what got in the way and helps you choose an easier step.","Melior te pregunta qué se interpuso y te ayuda a elegir un paso más fácil."]
];
const audience=[
 [PickUpIcon,"You start strong, then drop it","Empiezas con ganas y lo sueltas","Gym, reading, water: great for a week, gone by the second. Here coming back is part of the plan.","Gym, lectura, agua: una semana increíble y a la segunda ya no. Aquí volver es parte del plan."],
 [OpenDayIcon,"Streaks make you feel worse","Las rachas te hacen sentir peor","If losing a streak makes you quit the whole thing, this one has no counter to lose.","Si perder una racha te hace abandonar todo, aquí no hay contador que perder."],
 [NotebookIcon,"You want to write it down, privately","Quieres escribirlo, sin que nadie lo lea","A journal to think about what got in the way, encrypted on your device.","Un diario para pensar qué se interpuso, cifrado en tu dispositivo."]
];
const differences=[
 [ReturnIcon,"No guilt","Sin culpa","A bad day does not erase what you have already done.","Un mal día no borra lo que ya hiciste."],
 [ThreeIcon,"Never too much","Sin saturarte","Three active habits at most.","Máximo tres hábitos activos a la vez."],
 [LockIcon,"Private","Privada","Your journal is encrypted on your device, and the app uses no AI.","Tu diario se cifra en tu dispositivo y la app no usa IA."]
];
// Platform glyphs from Simple Icons (Apple and Android); used only to identify supported platforms.
function ApplePlatformIcon({size=24}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>}
function AndroidPlatformIcon({size=24}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z"/></svg>}
const platforms=[
 [Laptop,"Web & PWA","Web y PWA","Available in beta","Disponible en beta","Use Melior in your computer or mobile browser, or install it as a PWA on compatible devices.","Usa Melior desde el navegador de tu computadora o celular, o instálalo como PWA en dispositivos compatibles.","available"],
 [ApplePlatformIcon,"Native iOS app","App nativa para iOS","In development","En desarrollo","Our first native app is in development for iPhone. It is the same Melior and the same account you use on the web, made native for iOS.","Nuestra primera app nativa está en desarrollo para iPhone, llevando la experiencia de Melior a iOS.","building"],
 [AndroidPlatformIcon,"Native Android app","App nativa para Android","Planned","Planeada","Android is planned to follow iOS, bringing the same personal space to more devices.","Android llegará después de iOS, con la intención de llevar el mismo espacio personal a más dispositivos.","planned"]
];
const privacyFeatures=[
 [VaultIcon,"A vault of your own","Una bóveda propia","Your personal workspace — including journal, reading, habits and plans — is encrypted on your device before it is saved to the cloud. Your vault passphrase and recovery key are yours to keep.","Tu espacio personal — incluido el diario, la lectura, los hábitos y los planes — se cifra en tu dispositivo antes de guardarse en la nube. Tú conservas la frase de acceso y la clave de recuperación de tu bóveda."],
 [KeyIcon,"Your account, your access","Tu cuenta, tu acceso","Your records are tied to your account. Add a second factor with an authenticator app for an extra layer of sign-in protection.","Tus registros están vinculados a tu cuenta. Añade un segundo factor con una aplicación autenticadora para proteger tu inicio de sesión."],
 [ShieldIcon,"Protection in the background","Protección sin ruido","We use safeguards designed to limit abusive requests, prevent bots from overwhelming the service and keep private pages out of the offline web cache. Reminder titles are encrypted when saved by the app.","Incorporamos medidas diseñadas para limitar solicitudes abusivas, evitar que los bots saturen el servicio y mantener las páginas privadas fuera de la caché sin conexión de la aplicación web. Los títulos de los recordatorios se cifran al guardarlos desde la app."]
];
// The pile of pending things that steps back when Today arrives. Decorative only.
const pending=[
 ["Answer emails","Responder correos"],["Pay the electricity","Pagar la luz"],["Go to the gym","Ir al gym"],["Call mom","Llamar a mamá"],
 ["Study English","Estudiar inglés"],["Tidy the closet","Ordenar el clóset"],["Sleep earlier","Dormir temprano"]
];
// A cropped, working sample of Today: tapping it shows what the app asks of you. Nothing is saved.
function TodayPreview({s}){
 const [state,setState]=useState("open"),done=state==="done",rest=state==="rest";
 const root=useRef(null),[play,setPlay]=useState(false);
 // On small screens the sample sits below the fold, so the entrance waits until it is seen.
 useEffect(()=>{
  if(!window.IntersectionObserver){setPlay(true);return}
  const seen=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){setPlay(true);seen.disconnect()}},{threshold:.35});
  seen.observe(root.current);
  return()=>seen.disconnect();
 },[]);
 return <div ref={root} data-play={play?"":undefined} className="hero-today" role="group" aria-label={s("Try the Today screen: a sample habit, nothing is saved.","Prueba la pantalla Hoy: un hábito de ejemplo, no se guarda nada.")}><ul className="hero-pile" aria-hidden="true">{pending.map(([en,sp])=><li key={en}>{s(en,sp)}</li>)}</ul><div className="hero-today-card" data-state={state}>
  <span className="hero-today-label">{s("Today","Hoy")}</span>
  <span className="hero-today-habit">{s("Read one page","Leer una página")}</span>
  <span className="hero-today-one">{s("Start with just one. The rest can wait.","Empieza con uno. Lo demás puede esperar.")}</span>
  <button type="button" className="hero-today-done" aria-pressed={done} onClick={()=>setState(done?"open":"done")}><svg className="hero-today-check" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path pathLength="1" d="M4.5 12.5 9.5 17.5 19.5 6.5"/></svg>{done?s("Done for today","Listo por hoy"):s("Done","Hecho")}</button>
  <button type="button" className="hero-today-rest" onClick={()=>setState(state==="open"?"rest":"open")}>{state==="open"?s("Not today?","¿Hoy no?"):s("Undo","Deshacer")}</button>
  <p className="hero-today-note" role="status">{done?s("That was it. Close the app and go on.","Eso era todo. Cierra la app y sigue con tu día."):rest?s("Resting counts too. See you tomorrow.","Descansar también cuenta. Mañana seguimos."):s("Try it: tap “Done”. Nothing is saved.","Pruébalo: toca “Hecho”. No se guarda nada.")}</p>
 </div></div>
}
function LandingFaq({s}){
 const [expanded,setExpanded]=useState(null),base=useId();
 return <div className="landing-faq">{questions.map(([en,sp,answerEn,answerSp],index)=>{
  const open=expanded===index,triggerId=base+"-faq-question-"+index,panelId=base+"-faq-answer-"+index;
  return <div className="landing-faq-item" key={en} data-open={open}>
   <h3 className="landing-faq-heading"><button id={triggerId} type="button" className="landing-faq-trigger" aria-expanded={open} aria-controls={panelId} onClick={()=>setExpanded(current=>current===index?null:index)}><span>{s(en,sp)}</span><ChevronDown size={18} aria-hidden="true"/></button></h3>
   <div id={panelId} className="landing-faq-panel" role="region" aria-labelledby={triggerId} aria-hidden={!open} inert={!open}><div className="landing-faq-answer"><p>{s(answerEn,answerSp)}</p></div></div>
  </div>
 })}</div>
}
export default function Landing({local=false,localized=false}){
 const {language}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a;
 const page=useRef(null);
 useReveal(page);
 return <div ref={page} id="top" className="launch-page landing-page">
 <a className="skip-link" href="#main-content">{s("Skip to main content","Saltar al contenido principal")}</a><LaunchNav local={local} home localized={localized}/>
 <main id="main-content" tabIndex={-1}>
 <section className="launch-hero landing-hero"><div className="launch-heading">
 <p className="hero-kind">{s("Habit app with a private journal","App de hábitos con diario privado")}</p>
 <h1>{s("The app for picking your habits back up","La app para retomar tus hábitos")}</h1>
 <p>{s("For people who start strong and drop it a few days later. Choose one small habit; miss a day and pick it back up, no guilt.","Para quien empieza con ganas y lo deja a los pocos días. Elige un hábito pequeño; si fallas, lo retomas sin culpa.")}</p>
 <a className="launch-primary hero-cta" href="/beta">{s("Request free access","Pedir acceso gratis")}<ArrowRight size={19} aria-hidden="true"/></a>
 <p className="hero-beta">{s("Invite-only beta","Beta por invitación")}</p>
 </div><TodayPreview s={s}/></section>
 <section id="who" className="launch-section landing-section landing-who" aria-labelledby="who-title"><div className="landing-section-intro"><h2 id="who-title">{s("Is it for you?","¿Es para ti?")}</h2></div><div className="launch-feature-grid">{audience.map(([Icon,en,sp,bodyEn,bodySp])=><article key={en} data-reveal=""><Icon/><h3>{s(en,sp)}</h3><p>{s(bodyEn,bodySp)}</p></article>)}</div>
 <p className="who-not">{s("It is probably not for you if you want to track fifteen habits at once, compete with friends or chase a perfect streak.","Probablemente no es para ti si quieres seguir quince hábitos a la vez, competir con amigos o presumir una racha perfecta.")}</p></section>
 <section tabIndex={-1} id="how" className="launch-section landing-section landing-how"><div className="landing-section-intro"><h2>{s("How it works","Cómo funciona")}</h2></div>
 <div className="how-layout"><ol className="how-steps">{steps.map(([en,sp,bodyEn,bodySp],i)=><li key={en} data-reveal=""><span className="how-number" aria-hidden="true">{i+1}</span><div><h3>{s(en,sp)}</h3><p>{s(bodyEn,bodySp)}</p></div></li>)}</ol>
 <figure className="hero-shot"><img src={"/landing/restart-"+(es?"es":"en")+".webp"} width={780} height={1184} loading="lazy" alt={s("The Reflect and restart screen in Melior: what got in the way, what was within your control and one small next step.","La pantalla Reflexiona y retoma de Melior: qué se interpuso, qué dependía de ti y un pequeño paso siguiente.")}/><figcaption>{s("Step 3 in the app, with sample answers.","El paso 3 en la app, con respuestas de ejemplo.")}</figcaption></figure></div>
 <p className="how-platforms"><a href="#platforms"><span><Laptop size={16} aria-hidden="true"/>{s("On the web today","En la web hoy")}</span><span><ApplePlatformIcon size={16}/>{s("iPhone app in development","App para iPhone en desarrollo")}</span></a></p>
 <ProductFilm/></section>
 <section tabIndex={-1} id="what" className="launch-section landing-section landing-what"><div className="landing-section-intro"><h2>{s("Why it is different","Por qué es distinta")}</h2></div><div className="launch-feature-grid">{differences.map(([Icon,en,sp,bodyEn,bodySp])=><article key={en} data-reveal=""><Icon/><h3>{s(en,sp)}</h3><p>{s(bodyEn,bodySp)}</p></article>)}</div></section>
 <aside className="care-note" aria-label={s("What Melior is not","Lo que Melior no es")}><HeartHandshake size={22} aria-hidden="true"/><p><strong>{s("Melior does not replace a psychologist or psychiatrist.","Melior no sustituye a un psicólogo ni a un psiquiatra.")}</strong> {s("It is a personal space to write without judgment. It does not diagnose or treat addictions or any other condition.","Es un espacio personal para escribir sin juicios. No diagnostica ni trata adicciones ni ningún otro padecimiento.")} <a href="#help">{s("Free help lines","Líneas de ayuda gratuitas")}</a></p></aside>
 <section id="security" tabIndex={-1} className="launch-section landing-section landing-privacy" aria-labelledby="security-title">
 <div className="landing-section-intro"><p className="landing-section-label">{s("Privacy & security","Privacidad y seguridad")}</p><h2 id="security-title">{s("Your inner life belongs to you.","Tu mundo interior te pertenece.")}</h2><p>{s("Being honest with yourself takes trust. Melior is built to protect the personal space where you reflect, learn and grow — not to turn your life into data for someone else to analyze.","Ser honesto contigo mismo requiere confianza. Melior está diseñado para proteger el espacio personal donde reflexionas, aprendes y creces, no para convertir tu vida en datos que alguien más analice.")}</p></div>
 <div className="platform-grid">{privacyFeatures.map(([Icon,en,sp,bodyEn,bodySp])=><article className="platform-card" key={en} data-reveal=""><div className="platform-card-top"><Icon/></div><h3>{s(en,sp)}</h3><p>{s(bodyEn,bodySp)}</p></article>)}</div>
 <div className="how-note"><ShieldCheck size={20} aria-hidden="true"/><div><p>{s("Encryption protects records saved in your vault, not a compromised device or a file you export yourself. Keep your recovery key safe. Copies made before encryption may still be readable; our privacy notice says which ones.","El cifrado protege los registros guardados en tu bóveda, no un dispositivo comprometido ni un archivo que exportes tú mismo. Protege tu clave de recuperación. Las copias anteriores al cifrado podrían seguir siendo legibles; el aviso de privacidad explica cuáles.")}</p><a className="landing-text-link mt-3" href={"/"+language+"/privacy"}>{s("Read our privacy notice","Consulta nuestro aviso de privacidad")}<ArrowRight size={16} aria-hidden="true"/></a><details className="privacy-more"><summary>{s("How are reminders protected?","¿Cómo se protegen mis recordatorios?")}</summary><p>{s("The app encrypts reminder titles on your device before saving them. Earlier titles migrate when you access your reminders. The updated notification system is designed to use generic messages rather than show private titles on your lock screen. Scheduling information and delivery details remain available to the service.","La app cifra los títulos de tus recordatorios en tu dispositivo antes de guardarlos. Los títulos anteriores se migran al acceder a tus recordatorios. El sistema de notificaciones actualizado está diseñado para mostrar mensajes genéricos en lugar de títulos privados en tu pantalla bloqueada. La información de horarios y entrega sigue disponible para el servicio.")}</p></details></div></div>
 </section>
 <section id="platforms" className="launch-section landing-section landing-platforms" aria-labelledby="platforms-title"><div className="landing-section-intro"><h2 id="platforms-title">{s("Where you can use it","Dónde puedes usarla")}</h2></div><div className="platform-grid">{platforms.map(([Icon,en,sp,statusEn,statusSp,bodyEn,bodySp,status])=><article className="platform-card" key={status}><div className="platform-card-top"><Icon size={29} strokeWidth={1.5} aria-hidden="true"/><span className="platform-status" data-status={status}>{s(statusEn,statusSp)}</span></div><h3>{s(en,sp)}</h3><p>{s(bodyEn,bodySp)}</p></article>)}</div></section>
 <section id="questions" className="launch-section landing-section landing-questions" aria-labelledby="questions-title"><div className="landing-section-intro"><h2 id="questions-title">{s("Common questions about Melior","Preguntas frecuentes sobre Melior")}</h2></div><LandingFaq s={s}/></section>
 <section className="landing-cta"><div><h2>{s("Start with just one habit","Empieza con un solo hábito")}</h2><p>{s("Free beta by invitation. You get 6 months free in exchange for honest feedback.","Beta gratuita por invitación. Tienes 6 meses gratis a cambio de tu opinión honesta.")}</p><a className="launch-primary" href="/beta">{s("Request free access","Pedir acceso gratis")}<ArrowRight size={19} aria-hidden="true"/></a></div></section>
 </main><LaunchFooter home local={local}/>
 </div>
}
