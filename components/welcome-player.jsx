"use client";
import {useEffect,useRef,useState} from "react";
import {Play,Pause,RotateCcw,Maximize2,Minimize2,Captions,CaptionsOff,ScrollText,Volume2,VolumeX,X} from "lucide-react";
import {useAmbient} from "@/components/ambient-audio";
import {usePreferences} from "@/components/preferences";
import {WELCOME_SCENES,WELCOME_SECONDS,welcomeSceneAt} from "@/lib/welcome";
const W=1920,H=1080,IDLE_MS=2500;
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

export default function WelcomePlayer({title,onFinishedChange}){
 const {language}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en,i=es?1:0;
 const ambient=useAmbient();
 const [playing,setPlaying]=useState(false),[position,setPosition]=useState(0),[expanded,setExpanded]=useState(false);
 const [idle,setIdle]=useState(false),[keyboard,setKeyboard]=useState(false),[panel,setPanel]=useState(null);// "captions" | "transcript"
 const [captions,setCaptions]=useState(null);// null follows the interface language; "off" | "es" | "en"
 const canvas=useRef(null),film=useRef(null),at=useRef(0),timer=useRef(null),tapReveals=useRef(false);
 const {scene,index}=welcomeSceneAt(position),finished=position>=WELCOME_SECONDS;
 const captionLanguage=captions||language,c=captionLanguage==="es"?1:0;
 const caption=captionLanguage==="off"?"":(index===0?(c?"Gracias por estar aquí. ":"Thank you for being here. "):"")+scene.body[c];
 const shown=!playing||!idle||keyboard||panel!==null;
 const musicOn=ambient&&(ambient.mode==="on"||ambient.mode==="loading")&&ambient.level>0;

 function poke(){setIdle(false);clearTimeout(timer.current);timer.current=setTimeout(()=>setIdle(true),IDLE_MS)}
 function hideNow(){clearTimeout(timer.current);setIdle(true)}
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{onFinishedChange(finished)},[finished,onFinishedChange]);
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
  const change=()=>{if(!document.fullscreenElement)setExpanded(false)};
  document.addEventListener("fullscreenchange",change);
  return()=>{document.body.style.overflow=overflow;document.removeEventListener("fullscreenchange",change);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
 },[expanded]);
 useEffect(()=>{
  if(!expanded&&!panel)return;
  const key=e=>{if(e.key!=="Escape")return;if(panel)setPanel(null);else setExpanded(false)};
  document.addEventListener("keydown",key);return()=>document.removeEventListener("keydown",key);
 },[expanded,panel]);
 function toggleExpanded(){if(!expanded)film.current?.requestFullscreen?.().catch(()=>{});setExpanded(!expanded)}
 function seek(value){at.current=Math.max(0,Math.min(WELCOME_SECONDS,value));setPosition(at.current);const ctx=canvas.current?.getContext("2d");if(ctx)draw(ctx,at.current,window.matchMedia("(prefers-reduced-motion: reduce)").matches);if(at.current===WELCOME_SECONDS)setPlaying(false)}
 function toggle(){poke();if(finished){seek(0);setPlaying(true)}else{setPosition(at.current);setPlaying(v=>!v)}}
 // On touch, the first tap only brings hidden controls back.
 function stageDown(e){tapReveals.current=e.pointerType==="touch"&&!shown}
 function stageClick(){if(panel){setPanel(null);return}if(tapReveals.current){tapReveals.current=false;poke();return}toggle()}
 const open=name=>setPanel(v=>v===name?null:name);
 const playLabel=finished?s("Replay","Repetir"):playing?s("Pause","Pausar"):s("Play","Reproducir");

 return <figure ref={film} className={["welcome-film",expanded&&"is-expanded",shown?"is-active":"is-idle"].filter(Boolean).join(" ")} aria-labelledby="welcome-title"
   onPointerMove={poke} onPointerDown={()=>{setKeyboard(false);poke()}} onPointerLeave={e=>{if(e.pointerType==="mouse")hideNow()}}
   onFocus={e=>{if(e.target.matches(":focus-visible")){setKeyboard(true);poke()}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setKeyboard(false)}} onKeyDown={poke}>
  <div className="welcome-film-stage" onPointerDown={stageDown} onClick={stageClick}>
   <canvas ref={canvas} width={W} height={H} aria-hidden="true"/>
   <h2 className="welcome-film-title" key={index+"-"+language}>{index===0?title+".":scene.title[i]}</h2>
   {!playing&&position===0&&<button type="button" className="welcome-play" onClick={e=>{e.stopPropagation();toggle()}} aria-label={s("Play welcome video","Reproducir video de bienvenida")}><Play size={28} fill="currentColor" aria-hidden="true"/></button>}
  </div>
  {caption&&panel!=="transcript"&&<p className="welcome-caption" lang={captionLanguage}><span>{caption}</span></p>}
  {panel==="transcript"&&<div id="welcome-transcript" className="welcome-transcript" role="region" aria-label={s("Transcript","Transcripción")} tabIndex={0} lang={c?"es":"en"}>
   <button type="button" className="welcome-control welcome-transcript-close" onClick={()=>setPanel(null)} aria-label={s("Close transcript","Cerrar transcripción")}><X size={18}/></button>
   {WELCOME_SCENES.map((item,j)=><section key={j} aria-current={j===index?"true":undefined}><h3>{item.title[c]}</h3><p>{item.body[c]}</p></section>)}
  </div>}
  <figcaption className="welcome-film-controls">
   <label className="sr-only" htmlFor="welcome-position">{s("Video position","Posición del video")}</label>
   <input id="welcome-position" className="welcome-range welcome-seek" type="range" min={0} max={WELCOME_SECONDS} step={.1} value={position} aria-valuetext={clock(position)} onChange={e=>seek(Number(e.target.value))}/>
   <div className="welcome-play-row">
    <button type="button" className="welcome-control" onClick={toggle} aria-label={playLabel} title={playLabel}>{finished?<RotateCcw size={20}/>:playing?<Pause size={20}/>:<Play size={20}/>}</button>
    {ambient&&<div className="welcome-volume">
     <button type="button" className="welcome-control" data-ambient-toggle aria-pressed={musicOn} aria-label={musicOn?s("Mute music","Silenciar música"):s("Play music","Activar música")} title={ambient.mode==="error"?s("Audio unavailable. Try again.","Audio no disponible. Intenta nuevamente."):musicOn?s("Mute music","Silenciar música"):s("Play music","Activar música")} onClick={()=>{if(!musicOn&&ambient.level===0){ambient.setLevel(1);if(ambient.mode==="on")return}ambient.toggle()}}>{musicOn?<Volume2 size={20}/>:<VolumeX size={20}/>}</button>
     <input className="welcome-range" data-ambient-toggle type="range" min={0} max={1} step={.05} value={musicOn?ambient.level:0} aria-label={s("Music volume","Volumen de la música")} onChange={e=>{const v=Number(e.target.value);ambient.setLevel(v);if(v>0&&ambient.mode!=="on"&&ambient.mode!=="loading")ambient.toggle()}}/>
    </div>}
    <span className="welcome-time">{clock(position)} / {clock(WELCOME_SECONDS)}</span>
    <div className="welcome-captions">
     <button type="button" className="welcome-control" onClick={()=>open("captions")} aria-expanded={panel==="captions"} aria-label={s("Subtitles","Subtítulos")} title={s("Subtitles","Subtítulos")}>{captionLanguage==="off"?<CaptionsOff size={20}/>:<Captions size={20}/>}</button>
     {panel==="captions"&&<div className="welcome-menu" role="group" aria-label={s("Subtitles","Subtítulos")}>{[["off",s("Off","Desactivados")],["es","Español"],["en","English"]].map(([value,label])=><button type="button" key={value} aria-pressed={captionLanguage===value} onClick={()=>{setCaptions(value);setPanel(null)}}>{label}</button>)}</div>}
    </div>
    <button type="button" className="welcome-control" onClick={()=>open("transcript")} aria-expanded={panel==="transcript"} aria-controls="welcome-transcript" aria-label={s("Transcript","Transcripción")} title={s("Transcript","Transcripción")}><ScrollText size={20}/></button>
    <button type="button" className="welcome-control" onClick={toggleExpanded} aria-pressed={expanded} aria-label={expanded?s("Exit full screen","Salir de pantalla completa"):s("Full screen","Pantalla completa")} title={expanded?s("Exit full screen","Salir de pantalla completa"):s("Full screen","Pantalla completa")}>{expanded?<Minimize2 size={20}/>:<Maximize2 size={20}/>}</button>
   </div>
  </figcaption>
 </figure>
}
