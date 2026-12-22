"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowRight,Play,Pause,RotateCcw,Sun,Moon,Maximize2,Minimize2} from "lucide-react";
import {Button} from "@/components/ui/button";
import AmbientToggle from "@/components/ambient-audio";
import {usePreferences} from "@/components/preferences";
import {WELCOME_SCENES,WELCOME_SECONDS,welcomeSceneAt,welcomeTitle,readRegistrationUsername} from "@/lib/welcome";
const W=1920,H=1080;
const colors=["#2bc7ac","#8ec9e7","#e9ae52","#d17c62"];
function draw(ctx,time,reduce){
 const t=reduce?0:time,phase=t*.13;
 ctx.clearRect(0,0,W,H);
 const base=ctx.createLinearGradient(0,0,W,H);base.addColorStop(0,"#193642");base.addColorStop(1,"#0e6b64");ctx.fillStyle=base;ctx.fillRect(0,0,W,H);
 for(let n=0;n<4;n++){
  const x=W*(.72+.14*Math.sin(phase+n*1.6)),y=H*(.48+.28*Math.cos(phase*.8+n*1.9)),r=W*(.27+n*.035);
  const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,colors[n]+"66");glow.addColorStop(1,colors[n]+"00");ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 }
 const x=W*.80,y=H*.5;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(x,y,120+i*100+12*Math.sin(phase+i),0,Math.PI*2);ctx.strokeStyle="rgba(217,246,240,"+(.18-i*.022)+")";ctx.lineWidth=1.7;ctx.stroke()}
 const shade=ctx.createLinearGradient(0,0,W,0);shade.addColorStop(0,"#102c38e8");shade.addColorStop(.62,"#102c3870");shade.addColorStop(1,"#102c3810");ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
}
const clock=n=>Math.floor(n/60)+":"+String(Math.floor(n%60)).padStart(2,"0");
const firstName=v=>typeof v==="string"?v.trim().split(/\s+/)[0]||"":"";
export default function WelcomeIntro({client,user,gender,preferredUsername,preferredName,onFinish,onSignOut,issue}){
 const {language,theme,setLanguage,setTheme}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en,i=es?1:0;
 const [username,setUsername]=useState(preferredUsername||""),[playing,setPlaying]=useState(false),[position,setPosition]=useState(0),[expanded,setExpanded]=useState(false);
 const canvas=useRef(null),film=useRef(null),at=useRef(0),finishLock=useRef(false);
 const displayName=user.user_metadata?.full_name||user.user_metadata?.name||"";
 const {scene,index}=welcomeSceneAt(position),finished=position>=WELCOME_SECONDS;
 useEffect(()=>{if(preferredUsername){setUsername(preferredUsername);return}let live=true;readRegistrationUsername(client,user.id).then(v=>{if(live)setUsername(v)}).catch(()=>{});return()=>{live=false}},[client,user.id,preferredUsername]);
 useEffect(()=>{
  const ctx=canvas.current?.getContext("2d");if(!ctx)return;
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");let frame,last=performance.now(),paint=0,update=0;
  draw(ctx,at.current,media.matches);
  if(!playing)return;
  function tick(now){at.current=Math.min(WELCOME_SECONDS,at.current+Math.max(0,Math.min(.15,(now-last)/1000)));last=now;
   if(!media.matches&&now-paint>=45){draw(ctx,at.current,false);paint=now}
   if(now-update>=120||at.current===WELCOME_SECONDS){setPosition(at.current);update=now}
   if(at.current===WELCOME_SECONDS){setPlaying(false);return}frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick);
  const hide=()=>{if(document.hidden){setPosition(at.current);setPlaying(false)}};
  document.addEventListener("visibilitychange",hide);return()=>{cancelAnimationFrame(frame);document.removeEventListener("visibilitychange",hide)};
 },[playing]);
 // CSS overlay covers the viewport everywhere (iPhone Safari has no element fullscreen); native fullscreen is added where supported.
 useEffect(()=>{
  if(!expanded)return;
  const overflow=document.body.style.overflow;document.body.style.overflow="hidden";
  const key=e=>{if(e.key==="Escape")setExpanded(false)},change=()=>{if(!document.fullscreenElement)setExpanded(false)};
  document.addEventListener("keydown",key);document.addEventListener("fullscreenchange",change);
  return()=>{document.body.style.overflow=overflow;document.removeEventListener("keydown",key);document.removeEventListener("fullscreenchange",change);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
 },[expanded]);
 function toggleExpanded(){if(!expanded)film.current?.requestFullscreen?.().catch(()=>{});setExpanded(!expanded)}
 function seek(value){at.current=Math.max(0,Math.min(WELCOME_SECONDS,value));setPosition(at.current);const ctx=canvas.current?.getContext("2d");if(ctx)draw(ctx,at.current,window.matchMedia("(prefers-reduced-motion: reduce)").matches);if(at.current===WELCOME_SECONDS)setPlaying(false)}
 function toggle(){if(finished){seek(0);setPlaying(true)}else{setPosition(at.current);setPlaying(v=>!v)}}
 function finish(outcome){if(finishLock.current)return;finishLock.current=true;setPlaying(false);onFinish(outcome)}
 const label=welcomeTitle(language,gender,firstName(preferredName||displayName)||username);
 return <main className="onboarding-page welcome-page"><header className="launch-nav"><a href="/" aria-label="Melior"><span className="melior-vector melior-vector-full launch-logo"/></a><div className="launch-nav-actions"><button onClick={()=>setLanguage(es?"en":"es")}>{language.toUpperCase()}</button><AmbientToggle/><button aria-label={s("Change theme","Cambiar tema")} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button><button onClick={onSignOut}>{s("Sign out","Cerrar sesión")}</button></div></header>
 <section className="welcome-content" aria-labelledby="welcome-title">{issue}<div className="welcome-heading"><h1 id="welcome-title">{label}.</h1><p>{s("Thank you for giving yourself a moment and giving Melior a chance. Before entering your space, we invite you to watch this short introduction: why Melior exists, how to make it your own, and why the work of knowing yourself remains yours.","Gracias por dedicarte un momento y darle una oportunidad a Melior. Antes de entrar a tu espacio, te invitamos a ver esta breve introducción: por qué existe Melior, cómo hacerlo tuyo y por qué el trabajo de conocerte sigue siendo tuyo.")}</p></div>
 <figure ref={film} className={expanded?"welcome-film is-expanded":"welcome-film"} aria-labelledby="welcome-title"><div className="welcome-film-stage"><canvas ref={canvas} width={W} height={H} aria-hidden="true"/><div className="welcome-film-copy" key={index+"-"+language}><h2>{index===0?label+".":scene.title[i]}</h2><p>{index===0?s("Thank you for being here. ","Gracias por estar aquí. ")+scene.body[i]:scene.body[i]}</p></div>{!playing&&position===0&&<button type="button" className="welcome-play" onClick={toggle} aria-label={s("Play welcome video","Reproducir video de bienvenida")}><Play size={28} fill="currentColor" aria-hidden="true"/></button>}</div>
 <figcaption className="welcome-film-controls"><div className="welcome-play-row"><Button variant="ghost" size="icon" onClick={toggle} aria-label={finished?s("Replay","Repetir"):playing?s("Pause","Pausar"):s("Play","Reproducir")}>{finished?<RotateCcw/>:playing?<Pause/>:<Play/>}</Button><label className="sr-only" htmlFor="welcome-position">{s("Video position","Posición del video")}</label><input id="welcome-position" className="welcome-range" type="range" min={0} max={WELCOME_SECONDS} step={.1} value={position} onChange={e=>seek(Number(e.target.value))}/><span className="welcome-time">{clock(position)} / {clock(WELCOME_SECONDS)}</span><Button variant="ghost" size="icon" onClick={toggleExpanded} aria-pressed={expanded} aria-label={expanded?s("Exit full screen","Salir de pantalla completa"):s("Full screen","Pantalla completa")}>{expanded?<Minimize2/>:<Maximize2/>}</Button></div><p className="text-xs text-muted-foreground">{s("Original motion graphics with written narration. Optional ambient music in the header.","Motion graphics originales con narración escrita. Música ambiental opcional en el encabezado.")}</p></figcaption></figure>
 <div className="welcome-actions"><Button variant={finished?"default":"outline"} size="lg" onClick={()=>finish(finished?"completed":"skipped")}>{s("Enter my space","Entrar a mi espacio")}<ArrowRight size={17}/></Button>{!finished&&<p className="text-xs text-muted-foreground">{s("You can continue whenever you’re ready, even without watching the entire introduction.","Puedes continuar cuando quieras, aunque no termines de ver la introducción.")}</p>}</div>
 <details className="welcome-transcript"><summary>{s("Read the transcript instead","Leer la transcripción")}</summary><div>{WELCOME_SCENES.map((item,j)=><section key={j}><h3>{item.title[i]}</h3><p>{item.body[i]}</p></section>)}</div></details></section></main>
}
