"use client";
import {createContext,useContext,useEffect,useRef,useState} from "react";
import {Music2,VolumeX} from "@/components/icons";
import {usePreferences} from "@/components/preferences";
import {readOptionalPreference,writeOptionalPreference} from "@/lib/cookie-consent";
import {afterNextPaint} from "@/lib/login-submit";
import {resumeAudio,setAudioSession} from "@/lib/audio-session";
const Ambient=createContext(null);
const KEY="melior-ambient-enabled";
const URL="/audio/melior-ambient-v1.mp3";
const LEVEL=.20;

export function AmbientProvider({children}){
 const [mode,setMode]=useState("off"),[level,setLevelState]=useState(1),levelRef=useRef(1),engine=useRef(null),generation=useRef(0),requested=useRef(false),film=useRef(false),live=useRef(false);
 function volume(){const e=engine.current;if(!e)return;const t=e.ctx.currentTime;const target=requested.current&&!film.current&&!document.hidden?LEVEL*levelRef.current:0;
  e.gain.gain.cancelScheduledValues(t);e.gain.gain.setTargetAtTime(target,t,.12)}
 function setLevel(value){const next=Math.max(0,Math.min(1,value));levelRef.current=next;setLevelState(next);volume()}
 function persist(value){writeOptionalPreference(KEY,value?"yes":"no")}
 function stop(){requested.current=false;generation.current++;persist(false);setMode("off");volume();const e=engine.current;e?.abort?.abort();if(e){setTimeout(()=>{if(!requested.current&&engine.current===e){e.ctx.suspend().catch(()=>{});setAudioSession("auto")}},500)}}
 // Only a tap on the music button may sound over silent mode; a restored preference respects it.
 async function start(chosen=false){
  if(requested.current)return;if(chosen)setAudioSession("playback");requested.current=true;persist(true);setMode("loading");const tick=++generation.current;
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error("Audio not available");
   if(!engine.current){const ctx=new Audio(),gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);engine.current={ctx,gain,node:null,buffer:null,abort:null}}
   const e=engine.current;await resumeAudio(e.ctx);await afterNextPaint();if(!live.current||tick!==generation.current)return;
   if(!e.buffer){e.abort=new AbortController();const response=await fetch(URL,{signal:e.abort.signal});if(!response.ok)throw Error("Audio unavailable");const data=await response.arrayBuffer();if(tick!==generation.current)return;const decoded=await e.ctx.decodeAudioData(data);if(tick!==generation.current)return;e.buffer=decoded;e.abort=null}
   if(!e.node){const node=e.ctx.createBufferSource();node.buffer=e.buffer;node.loop=true;node.loopStart=0;node.loopEnd=e.buffer.duration;node.connect(e.gain);node.start();e.node=node}
   volume();setMode("on");
  }catch{if(live.current&&tick===generation.current){requested.current=false;persist(false);setMode("error");volume();engine.current?.ctx.suspend().catch(()=>{});setAudioSession("auto")}}
 }
 useEffect(()=>{
  live.current=true;
  const restore=e=>{if(!e.isTrusted||e.target?.closest?.("[data-ambient-toggle]")||!document.querySelector("[data-ambient-toggle]"))return;let enabled=false;try{enabled=readOptionalPreference(KEY)==="yes"}catch{}if(enabled)void start();document.removeEventListener("click",restore);document.removeEventListener("keydown",restore)};
  const visibility=()=>{volume();const e=engine.current;if(!e)return;if(document.hidden){setTimeout(()=>{if(document.hidden&&engine.current===e)e.ctx.suspend().catch(()=>{})},500)}else if(requested.current)e.ctx.resume().catch(()=>{})};
  // After a call, Siri or a locked screen, iOS may only let the audio return on the next tap.
  const recover=()=>{const e=engine.current;if(requested.current&&e?.node&&e.ctx.state!=="running")e.ctx.resume().catch(()=>{})};
  const filmSound=e=>{film.current=Boolean(e.detail);volume()};
  document.addEventListener("click",restore);document.addEventListener("click",recover);document.addEventListener("keydown",restore);document.addEventListener("visibilitychange",visibility);window.addEventListener("melior-film-audio",filmSound);
  return()=>{live.current=false;generation.current++;requested.current=false;document.removeEventListener("click",restore);document.removeEventListener("click",recover);document.removeEventListener("keydown",restore);document.removeEventListener("visibilitychange",visibility);window.removeEventListener("melior-film-audio",filmSound);const e=engine.current;engine.current=null;e?.abort?.abort();e?.ctx.close().catch(()=>{});setAudioSession("auto")};
 },[]);
 return <Ambient.Provider value={{mode,level,setLevel,toggle:()=>requested.current?stop():void start(true)}}>{children}</Ambient.Provider>
}
export const useAmbient=()=>useContext(Ambient);
export default function AmbientToggle({className="",label=false}){
 const ambient=useContext(Ambient),{language}=usePreferences(),es=language==="es";
 if(!ambient)return null;
 const on=ambient.mode==="on"||ambient.mode==="loading",title=on?(es?"Silenciar ambiente":"Mute ambience"):(es?"Activar música ambiental":"Enable ambient music");
 return <button type="button" className={"ambient-toggle "+className} data-ambient-toggle aria-pressed={on} aria-busy={ambient.mode==="loading"} aria-label={title} title={ambient.mode==="error"?(es?"Audio no disponible. Intenta nuevamente.":"Audio unavailable. Try again."):title} onClick={ambient.toggle}>{on?<Music2 size={18} aria-hidden="true"/>:<VolumeX size={18} aria-hidden="true"/>}{label&&<span>{title}</span>}</button>
}
