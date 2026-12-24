"use client";
import {useEffect,useRef,useState} from "react";
import {Play,Pause,RotateCcw,Maximize2,Minimize2,Captions,CaptionsOff,ScrollText,Volume2,VolumeX,X} from "@/components/icons";
import {usePreferences} from "@/components/preferences";
import {WELCOME_SCENES,welcomeAudio,welcomeCaption,welcomeDuration,welcomePositionIn,welcomeSceneAt} from "@/lib/welcome";
const W=1920,H=1080,IDLE_MS=2500;
// The illustrations are painted from the narration's clock, so pausing freezes the picture too.
function paintScene(ctx,image,progress,alpha){
 if(!image?.complete||!image.naturalWidth)return;
 const scale=1+.06*progress,w=W*scale,h=H*scale;
 ctx.globalAlpha=alpha;ctx.drawImage(image,(W-w)*.75,(H-h)*.5,w,h);ctx.globalAlpha=1;
}
function draw(ctx,time,reduce,language,images){
 const {index,elapsed,progress}=welcomeSceneAt(time,language),fade=reduce?1:Math.min(1,elapsed/.8);
 ctx.fillStyle="#102c30";ctx.fillRect(0,0,W,H);
 if(index>0&&fade<1)paintScene(ctx,images[index-1],reduce?0:1,1);
 paintScene(ctx,images[index],reduce?0:progress,index>0?fade:1);
 const shade=ctx.createLinearGradient(0,0,W,0);shade.addColorStop(0,"#0b2229cc");shade.addColorStop(.5,"#0b222955");shade.addColorStop(.75,"#0b222900");ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
}
const clock=n=>Math.floor(n/60)+":"+String(Math.floor(n%60)).padStart(2,"0");

export default function WelcomePlayer({onFinishedChange}){
 const {language}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en,i=es?1:0;
 const [playing,setPlaying]=useState(false),[position,setPosition]=useState(0),[expanded,setExpanded]=useState(false);
 const [idle,setIdle]=useState(false),[keyboard,setKeyboard]=useState(false),[panel,setPanel]=useState(null);// "captions" | "transcript"
 const [captions,setCaptions]=useState("off");// narration is the content; subtitles are opt-in: "off" | "es" | "en"
 const [volume,setVolume]=useState(1),[muted,setMuted]=useState(false),[noVoice,setNoVoice]=useState(false);
 const canvas=useRef(null),film=useRef(null),at=useRef(0),timer=useRef(null),tapReveals=useRef(false),voice=useRef(null),images=useRef([]),spoken=useRef(language),silent=useRef(false);
 const total=welcomeDuration(language);
 const {scene,index}=welcomeSceneAt(position,language),finished=position>=total;
 // Without the recording the story is still readable: subtitles turn on by themselves.
 const captionLanguage=noVoice&&captions==="off"?language:captions,c=captionLanguage==="es"?1:captionLanguage==="en"?0:i;
 const caption=captionLanguage==="off"?"":welcomeCaption(position,language,captionLanguage);
 useEffect(()=>{draws()},[index,language]);
 const shown=!playing||!idle||keyboard||panel!==null;

 function poke(){setIdle(false);clearTimeout(timer.current);timer.current=setTimeout(()=>setIdle(true),IDLE_MS)}
 function hideNow(){clearTimeout(timer.current);setIdle(true)}
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{
  images.current=WELCOME_SCENES.map(item=>{const image=new Image();image.onload=()=>draws();image.src=item.image;return image});
  return()=>images.current.forEach(image=>{image.onload=null});
 },[]);
 useEffect(()=>{onFinishedChange(finished)},[finished,onFinishedChange]);
 // The film owns the sound from the first play until it ends, so pausing leaves nothing playing.
 const owns=playing||(position>0&&!finished);
 useEffect(()=>{window.dispatchEvent(new CustomEvent("melior-film-audio",{detail:owns}))},[owns]);
 useEffect(()=>{const audio=voice.current;return()=>{audio?.pause();window.dispatchEvent(new CustomEvent("melior-film-audio",{detail:false}))}},[]);
 useEffect(()=>{const audio=voice.current;if(!audio)return;audio.volume=volume;audio.muted=muted},[volume,muted]);
 // A new interface language swaps the recording: keep the same moment of the story, paused.
 useEffect(()=>{
  if(spoken.current===language)return;
  const next=welcomePositionIn(at.current,spoken.current,language);spoken.current=language;silent.current=false;setNoVoice(false);setPlaying(false);
  const audio=voice.current;if(audio){audio.pause();audio.load()}
  at.current=next;setPosition(next);
 },[language]);
 useEffect(()=>{
  const ctx=canvas.current?.getContext("2d");if(!ctx)return;
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");let frame,last=performance.now(),paint=0,update=0;
  draw(ctx,at.current,media.matches,language,images.current);
  if(!playing)return;
  // The narration is the clock, so picture, text and voice can't drift. A timer is the fallback without audio.
  function tick(now){const audio=voice.current;
   // iPhone Safari may not load the recording until play: until it has, keep the chosen moment.
   at.current=Math.min(total,silent.current||!audio?at.current+Math.max(0,Math.min(.15,(now-last)/1000)):audio.readyState?audio.currentTime:at.current);last=now;
   if(audio?.ended&&!silent.current)at.current=total;
   if(!media.matches&&now-paint>=45){draw(ctx,at.current,false,language,images.current);paint=now}
   if(now-update>=120||at.current===total){setPosition(at.current);update=now}
   if(at.current===total){setPlaying(false);return}frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick);
  const hide=()=>{if(document.hidden)pause()};
  document.addEventListener("visibilitychange",hide);return()=>{cancelAnimationFrame(frame);document.removeEventListener("visibilitychange",hide)};
 },[playing,total,language]);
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
 function draws(){const ctx=canvas.current?.getContext("2d");if(ctx)draw(ctx,at.current,window.matchMedia("(prefers-reduced-motion: reduce)").matches,spoken.current,images.current)}
 // Sets the recording's time, also when its metadata hasn't arrived yet.
 function cue(time){const audio=voice.current;if(!audio)return;if(audio.readyState)audio.currentTime=time;else audio.addEventListener("loadedmetadata",()=>{audio.currentTime=at.current},{once:true})}
 function pause(){voice.current?.pause();setPosition(at.current);setPlaying(false)}
 // Must run inside the tap itself: browsers only allow sound after a user gesture.
 function play(){
  const audio=voice.current;setPlaying(true);if(!audio)return;
  if(audio.error){silent.current=false;audio.load()}
  cue(at.current);
  audio.play().then(()=>{silent.current=false;setNoVoice(false)}).catch(error=>{if(error?.name==="AbortError")return;silent.current=true;setNoVoice(true)});
 }
 function seek(value){at.current=Math.max(0,Math.min(total,value));setPosition(at.current);cue(at.current);draws();if(at.current===total){voice.current?.pause();setPlaying(false)}}
 function toggle(){poke();if(finished){seek(0);play()}else if(playing)pause();else play()}
 // Calls, headphones or lock-screen controls can pause or resume the voice from outside the player.
 function voicePaused(){const audio=voice.current;if(audio&&audio.paused&&!audio.ended&&!audio.error&&!silent.current){setPosition(at.current);setPlaying(false)}}
 // On touch, the first tap only brings hidden controls back.
 function stageDown(e){tapReveals.current=e.pointerType==="touch"&&!shown}
 function stageClick(){if(panel){setPanel(null);return}if(tapReveals.current){tapReveals.current=false;poke();return}toggle()}
 const open=name=>setPanel(v=>v===name?null:name);
 const silenced=muted||volume===0||noVoice,voiceLabel=silenced?s("Turn voice on","Activar voz"):s("Mute voice","Silenciar voz");
 const playLabel=finished?s("Replay","Repetir"):playing?s("Pause","Pausar"):s("Play","Reproducir");

 return <figure ref={film} className={["welcome-film",expanded&&"is-expanded",shown?"is-active":"is-idle"].filter(Boolean).join(" ")} aria-labelledby="welcome-title"
   onPointerMove={poke} onPointerDown={()=>{setKeyboard(false);poke()}} onPointerLeave={e=>{if(e.pointerType==="mouse")hideNow()}}
   onFocus={e=>{if(e.target.matches(":focus-visible")){setKeyboard(true);poke()}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setKeyboard(false)}} onKeyDown={poke}>
  <audio ref={voice} src={welcomeAudio(language)} preload="metadata" onPause={voicePaused} onPlay={()=>setPlaying(true)} onError={()=>{silent.current=true;setNoVoice(true)}}/>
  <div className="welcome-film-stage" onPointerDown={stageDown} onClick={stageClick}>
   <canvas ref={canvas} width={W} height={H} aria-hidden="true"/>
   <div className="welcome-film-copy" key={index+"-"+language}>{/* The page already greets by name, so the opening scene shows only its cue. */}{index>0&&<h2 className="welcome-film-title">{scene.title[i]}</h2>}<p className="welcome-film-cue">{scene.cue[i]}</p></div>
   {!playing&&position===0&&<button type="button" className="welcome-play" onClick={e=>{e.stopPropagation();toggle()}} aria-label={s("Play welcome video","Reproducir video de bienvenida")}><Play size={28} fill="currentColor" aria-hidden="true"/></button>}
  </div>
  {caption&&panel!=="transcript"&&<p className="welcome-caption" lang={captionLanguage}><span>{caption}</span></p>}
  {panel==="transcript"&&<div id="welcome-transcript" className="welcome-transcript" role="region" aria-label={s("Transcript","Transcripción")} tabIndex={0} lang={c?"es":"en"}>
   <button type="button" className="welcome-control welcome-transcript-close" onClick={()=>setPanel(null)} aria-label={s("Close transcript","Cerrar transcripción")}><X size={18}/></button>
   {WELCOME_SCENES.map((item,j)=><section key={j} aria-current={j===index?"true":undefined}><h3>{item.title[c]}</h3><p>{item.body[c]}</p></section>)}
   <p>{s("Voice and illustrations were generated with AI.","La voz y las ilustraciones se generaron con IA.")}</p>
  </div>}
  <figcaption className="welcome-film-controls">
   <label className="sr-only" htmlFor="welcome-position">{s("Video position","Posición del video")}</label>
   <input id="welcome-position" className="welcome-range welcome-seek" type="range" min={0} max={total} step={.1} value={position} aria-valuetext={clock(position)} onChange={e=>seek(Number(e.target.value))}/>
   <div className="welcome-play-row">
    <button type="button" className="welcome-control" onClick={toggle} aria-label={playLabel} title={playLabel}>{finished?<RotateCcw size={20}/>:playing?<Pause size={20}/>:<Play size={20}/>}</button>
    <div className="welcome-volume">
     <button type="button" className="welcome-control" aria-pressed={!silenced} aria-label={voiceLabel} title={noVoice?s("Audio unavailable. Subtitles are on.","Audio no disponible. Subtítulos activados."):voiceLabel} onClick={()=>{if(silenced){setMuted(false);if(volume===0)setVolume(1)}else setMuted(true)}}>{silenced?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>
     <input className="welcome-range" type="range" min={0} max={1} step={.05} value={silenced?0:volume} aria-label={s("Voice volume","Volumen de la voz")} onChange={e=>{const v=Number(e.target.value);setVolume(v);setMuted(v===0)}}/>
    </div>
    <span className="welcome-time">{clock(position)} / {clock(total)}</span>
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
