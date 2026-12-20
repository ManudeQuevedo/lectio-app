"use client";
import {useEffect,useRef,useState} from "react";
import {Play,Pause,Volume2,VolumeX,Download,RotateCcw} from "lucide-react";
import {drawFilm,FILM_SECONDS,SCENES} from "@/lib/product-film";
import {afterNextPaint} from "@/lib/login-submit";
import {prepareSoundtrack} from "@/lib/film-audio-client";
import {usePreferences} from "@/components/preferences";
export default function ProductFilm(){
 const {language}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a;
 const audioGeneration=useRef(0),canvas=useRef(null),at=useRef(0),audio=useRef(null),buffer=useRef(null),soundCache=useRef(new Map()),audioAbort=useRef(null),source=useRef(null),exporting=useRef(null),downloadUrl=useRef(null);
 const [rendering,setRendering]=useState(false),[playing,setPlaying]=useState(false),[sound,setSound]=useState(false),[soundPending,setSoundPending]=useState(false),[position,setPosition]=useState(0),[exportState,setExportState]=useState(""),[canExport,setCanExport]=useState(false);
 function stopAudio(){audioGeneration.current++;try{source.current?.stop()}catch{}source.current=null;setSoundPending(false)}
 async function startAudio(){
  stopAudio();const generation=audioGeneration.current;
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio){setSound(false);return}
   // Resume within the user gesture; defer synthesis to a worker after the button paints.
   audio.current??=new Audio();const context=audio.current;const resumed=context.resume();setSoundPending(!buffer.current);
   await resumed;await afterNextPaint();if(audioGeneration.current!==generation)return;
   if(!buffer.current){
    const prepared=await prepareSoundtrack(context,soundCache.current,audioAbort.current?.signal);
    if(audioGeneration.current!==generation)return;buffer.current=prepared;
   }
   const node=context.createBufferSource();node.buffer=buffer.current;node.loop=true;node.connect(context.destination);node.start(0,at.current);source.current=node;setSoundPending(false);
  }catch{if(audioGeneration.current===generation){setSound(false);setSoundPending(false)}}
 }
 function toggle(){if(playing){setPlaying(false);stopAudio()}else{setPlaying(true);if(sound)void startAudio()}}
 function toggleSound(){if(sound){stopAudio();setSound(false)}else{setSound(true);setPlaying(true);void startAudio()}}
 function seek(value){at.current=value>=FILM_SECONDS?0:value;setPosition(at.current);requestAnimationFrame(()=>{const c=canvas.current;if(c)drawFilm(c.getContext("2d"),at.current===0?.65:at.current,language)});if(playing&&sound)void startAudio()}
 useEffect(()=>{window.dispatchEvent(new CustomEvent("melior-film-audio",{detail:playing&&sound}));return()=>window.dispatchEvent(new CustomEvent("melior-film-audio",{detail:false}))},[playing,sound]);
 useEffect(()=>{audioAbort.current=new AbortController();setCanExport(Boolean(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream));return()=>{audioAbort.current?.abort();soundCache.current.clear();stopAudio();audio.current?.close().catch(()=>{});audio.current=null;buffer.current=null;exporting.current?.();if(downloadUrl.current)URL.revokeObjectURL(downloadUrl.current)}},[]);
 useEffect(()=>{const c=canvas.current;if(!c)return;const ctx=c.getContext("2d");let id,last=performance.now(),updated=0,drawn=0;const frame=now=>{if(!playing){drawFilm(ctx,at.current===0?.65:at.current,language);return}at.current=(at.current+Math.min(.25,(now-last)/1000))%FILM_SECONDS;last=now;if(now-drawn>=30){drawFilm(ctx,at.current,language);drawn=now}if(now-updated>150){setPosition(at.current);updated=now}id=requestAnimationFrame(frame)};id=requestAnimationFrame(frame);return()=>cancelAnimationFrame(id)},[playing,language]);
 async function exportUhd(){
  if(rendering||exporting.current)return;setRendering(true);setPlaying(false);stopAudio();setExportState(s("Rendering 4K with audio…","Renderizando 4K con audio…"));
  let mix,stream,recorder,id,node,finished=false;
  const cleanup=()=>{cancelAnimationFrame(id);try{node?.stop()}catch{}stream?.getTracks().forEach(t=>t.stop());mix?.close().catch(()=>{});exporting.current=null;setRendering(false)};
  try{const c=document.createElement("canvas");c.width=3840;c.height=2160;const ctx=c.getContext("2d");drawFilm(ctx,0,language);
   const Audio=window.AudioContext||window.webkitAudioContext;mix=new Audio();await mix.resume();const dest=mix.createMediaStreamDestination();node=mix.createBufferSource();node.buffer=await prepareSoundtrack(mix,soundCache.current,audioAbort.current?.signal);node.connect(dest);
   stream=c.captureStream(24);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/mp4"].find(x=>MediaRecorder.isTypeSupported(x));recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:14000000,audioBitsPerSecond:128000});
   const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onerror=()=>{cleanup();setExportState(s("Unable to render on this device.","No se pudo renderizar en este dispositivo."))};
   recorder.onstop=()=>{if(finished){if(downloadUrl.current)URL.revokeObjectURL(downloadUrl.current);const type=recorder.mimeType||"video/webm";downloadUrl.current=URL.createObjectURL(new Blob(chunks,{type}));const a=document.createElement("a");a.href=downloadUrl.current;a.download="melior-product-4k."+(type.includes("mp4")?"mp4":"webm");a.click();setExportState(s("4K video ready.","Video 4K listo."))}cleanup()};
   exporting.current=()=>{finished=false;if(recorder?.state==="recording")recorder.stop();cleanup()};
   recorder.start();node.start();const start=performance.now();const render=now=>{const seconds=(now-start)/1000;if(seconds>=FILM_SECONDS){finished=true;recorder.stop();return}drawFilm(ctx,seconds,language);id=requestAnimationFrame(render)};id=requestAnimationFrame(render);
  }catch{cleanup();setExportState(s("4K export isn't supported on this device.","La exportación 4K no es compatible con este dispositivo."))}
 }
 return <figure className="product-film"><div className="film-screen"><canvas ref={canvas} width={1920} height={1080} role="img" aria-label={s("Animated Melior product walkthrough with illustrative dashboard scenes.","Recorrido animado de Melior con escenas ilustrativas del dashboard.")}/>{!playing&&<button className="film-play-overlay" onClick={toggle} aria-label={s("Play product film","Reproducir video del producto")}><Play size={30} fill="currentColor"/></button>}</div><div className="film-controls"><button onClick={toggle} aria-label={playing?s("Pause","Pausar"):s("Play","Reproducir")}>{playing?<Pause size={18}/>:<Play size={18}/>}</button><button onClick={()=>seek(0)} aria-label={s("Restart","Reiniciar")}><RotateCcw size={16}/></button><input type="range" min={0} max={FILM_SECONDS} step={.1} value={position} onChange={e=>seek(Number(e.target.value))} aria-label={s("Video position","Posición del video")} aria-valuetext={s(Math.floor(position)+" of "+FILM_SECONDS+" seconds",Math.floor(position)+" de "+FILM_SECONDS+" segundos")}/><span className="film-time">{Math.floor(position).toString().padStart(2,"0")} / {FILM_SECONDS}s</span><button onClick={toggleSound} aria-label={sound?s("Mute","Silenciar"):s("Play with music","Reproducir con música")} aria-pressed={sound} aria-busy={soundPending}>{sound?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>{canExport&&<button disabled={rendering} onClick={exportUhd} aria-label={s("Export UHD video with music","Exportar video UHD con música")} title={s("Export UHD video with music","Exportar video UHD con música")}><Download size={17}/><span>4K</span></button>}</div><details className="film-transcript"><summary>{s("Read the product walkthrough","Leer la descripción del producto")}</summary>{SCENES.map(scene=><p key={scene.section[0]}>{scene.section[es?1:0]}: {scene.benefit[es?1:0]}</p>)}</details><figcaption className="film-caption">{s(`${FILM_SECONDS} seconds · Original 120 BPM soundtrack · Illustrative demo`,`${FILM_SECONDS} segundos · Música original a 120 BPM · Demostración ilustrativa`)}<span role="status">{soundPending?s("Preparing music…","Preparando música…"):exportState}</span></figcaption></figure>
}
