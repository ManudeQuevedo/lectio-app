"use client";
import {useEffect,useRef,useState} from "react";
import {Play,Pause,Volume2,VolumeX,Download,RotateCcw,ArrowRight,ChevronDown} from "lucide-react";
import {drawFilm,sceneAt,filmAudio,FILM_LOGO,FILM_SECONDS,SCENES} from "@/lib/product-film";
import {usePreferences} from "@/components/preferences";

function loadImages(){
 return Object.fromEntries([FILM_LOGO,...SCENES.flatMap(s=>s.grid||s.image||[])].map(src=>{const image=new Image();image.src=src;return [src,image]}));
}
function loadVideos(){
 return Object.fromEntries(SCENES.filter(s=>s.video).map(s=>{const video=document.createElement("video");video.muted=true;video.playsInline=true;video.preload="auto";video.src=s.video;return [s.video,video]}));
}
// Keeps the animated illustrations on the narration's clock.
function syncVideos(videos,time,language,playing){
 const {scene,local}=sceneAt(time,language);
 for(const [src,video] of Object.entries(videos)){
  const current=scene.video===src,target=current?Math.min(local,(video.duration||local+1)-.05):0;
  if(Math.abs(video.currentTime-target)>(current&&playing?.35:.05)&&video.readyState)video.currentTime=target;
  if(current&&playing&&local<video.duration){if(video.paused)video.play().catch(()=>{})}else if(!video.paused)video.pause();
 }
}
// The story's three parts, as jump points and as the segments of the progress bar.
const CHAPTERS=[["mom","Before","Antes"],["breathe","With Melior","Con Melior"],["better","After","Después"]];
const clock=seconds=>Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");
// The film is drawn on a canvas, so it needs the brand typefaces by name.
function brandFonts(element){
 const style=element&&getComputedStyle(element),read=(name,fallback)=>style?.getPropertyValue(name).trim()||fallback;
 return {serif:read("--font-newsreader","Georgia"),sans:read("--font-inter","sans-serif")};
}
const loaded=media=>new Promise(resolve=>{
 if(media.complete||media.readyState>=2){resolve();return}
 const done=()=>resolve();media.addEventListener(media.tagName==="VIDEO"?"loadeddata":"load",done,{once:true});media.addEventListener("error",done,{once:true});setTimeout(done,15000);
});

export default function ProductFilm(){
 const {language}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a,l=es?1:0;
 const canvas=useRef(null),voice=useRef(null),media=useRef({images:{},videos:{}}),at=useRef(0),silent=useRef(false),exporting=useRef(null),downloadUrl=useRef(null),spoken=useRef(language);
 const [playing,setPlaying]=useState(false),[position,setPosition]=useState(0),[muted,setMuted]=useState(false),[rendering,setRendering]=useState(false),[exportState,setExportState]=useState(""),[canExport,setCanExport]=useState(false);
 const {scene}=sceneAt(position,language),finished=position>=FILM_SECONDS;
 const reduced=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 function paint(){
  const ctx=canvas.current?.getContext("2d");if(!ctx)return;
  // Before the first play the opening illustration is the poster.
  drawFilm(ctx,at.current||.65,spoken.current,media.current,{still:reduced(),fonts:brandFonts(canvas.current)});
 }
 function prepareVideos(){
  if(Object.keys(media.current.videos).length||reduced())return;
  media.current.videos=loadVideos();
  Object.values(media.current.videos).forEach(v=>{v.onseeked=v.onloadeddata=paint});
 }
 // Must run inside the tap itself: browsers only allow sound after a user gesture.
 function play(){
  const audio=voice.current;if(at.current>=FILM_SECONDS)seek(0);
  prepareVideos();setPlaying(true);if(!audio)return;
  if(audio.readyState)audio.currentTime=at.current;else audio.addEventListener("loadedmetadata",()=>{audio.currentTime=at.current},{once:true});
  audio.play().then(()=>{silent.current=false}).catch(error=>{if(error?.name!=="AbortError")silent.current=true});
 }
 function pause(){voice.current?.pause();setPosition(at.current);setPlaying(false)}
 function toggle(){if(playing)pause();else play()}
 function seek(value){
  at.current=Math.max(0,Math.min(FILM_SECONDS,value));setPosition(at.current);
  if(voice.current?.readyState)voice.current.currentTime=at.current;
  syncVideos(media.current.videos,at.current,spoken.current,false);paint();
 }
 useEffect(()=>{
  setCanExport(Boolean(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream));
  const images=loadImages();media.current.images=images;Object.values(images).forEach(i=>{i.onload=paint});paint();
  const {serif,sans}=brandFonts(canvas.current);Promise.all([document.fonts?.load("400 40px "+serif),document.fonts?.load("400 40px "+sans)]).then(paint,()=>{});
  const audio=voice.current;
  return()=>{audio?.pause();Object.values(images).forEach(i=>{i.onload=null});Object.values(media.current.videos).forEach(v=>v.pause());exporting.current?.();if(downloadUrl.current)URL.revokeObjectURL(downloadUrl.current)};
 },[]);
 // Each language has its own recording and timing: a change starts the story again, paused.
 useEffect(()=>{
  if(spoken.current===language)return;
  spoken.current=language;silent.current=false;setPlaying(false);voice.current?.pause();voice.current?.load();seek(0);
 },[language]);
 useEffect(()=>{window.dispatchEvent(new CustomEvent("melior-film-audio",{detail:playing&&!muted}));return()=>window.dispatchEvent(new CustomEvent("melior-film-audio",{detail:false}))},[playing,muted]);
 useEffect(()=>{if(voice.current)voice.current.muted=muted},[muted]);
 useEffect(()=>{
  if(!playing){syncVideos(media.current.videos,at.current,language,false);paint();return}
  let id,last=performance.now(),updated=0,drawn=0;
  const still=reduced();
  // The narration is the clock, so picture, captions and voice can't drift. A timer is the fallback without audio.
  const frame=now=>{
   const audio=voice.current;
   at.current=Math.min(FILM_SECONDS,silent.current||!audio||audio.error?at.current+Math.max(0,Math.min(.25,(now-last)/1000)):audio.ended?FILM_SECONDS:audio.readyState?audio.currentTime:at.current);last=now;
   syncVideos(media.current.videos,at.current,language,true);
   if(now-drawn>=40){paint();drawn=now}
   if(now-updated>150||at.current>=FILM_SECONDS){setPosition(at.current);updated=now}
   if(at.current>=FILM_SECONDS){paint();setPlaying(false);return}
   id=requestAnimationFrame(frame);
  };
  id=requestAnimationFrame(frame);
  const hide=()=>{if(document.hidden)pause()};
  document.addEventListener("visibilitychange",hide);
  return()=>{cancelAnimationFrame(id);document.removeEventListener("visibilitychange",hide);if(still)Object.values(media.current.videos).forEach(v=>v.pause())};
 },[playing,language]);
 async function exportUhd(){
  if(rendering||exporting.current)return;setRendering(true);pause();setExportState(s("Rendering 4K with audio…","Renderizando 4K con audio…"));
  let mix,stream,recorder,id,node,videos={},finished=false;
  const cleanup=()=>{cancelAnimationFrame(id);try{node?.stop()}catch{}Object.values(videos).forEach(v=>v.pause());stream?.getTracks().forEach(t=>t.stop());mix?.close().catch(()=>{});exporting.current=null;setRendering(false)};
  try{const c=document.createElement("canvas");c.width=3840;c.height=2160;const ctx=c.getContext("2d");
   const Audio=window.AudioContext||window.webkitAudioContext;mix=new Audio();await mix.resume();const dest=mix.createMediaStreamDestination();
   const response=await fetch(filmAudio(language));if(!response.ok)throw new Error("audio");node=mix.createBufferSource();node.buffer=await mix.decodeAudioData(await response.arrayBuffer());node.connect(dest);
   videos=loadVideos();const source={images:media.current.images,videos};await Promise.all([...Object.values(source.images),...Object.values(videos)].map(loaded));
   const render=seconds=>{syncVideos(videos,seconds,language,true);drawFilm(ctx,seconds,language,source,{captions:true,cta:true,fonts:brandFonts(canvas.current)})};render(0);
   stream=c.captureStream(24);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/mp4"].find(x=>MediaRecorder.isTypeSupported(x));recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:14000000,audioBitsPerSecond:128000});
   const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onerror=()=>{cleanup();setExportState(s("Unable to render on this device.","No se pudo renderizar en este dispositivo."))};
   recorder.onstop=()=>{if(finished){if(downloadUrl.current)URL.revokeObjectURL(downloadUrl.current);const type=recorder.mimeType||"video/webm";downloadUrl.current=URL.createObjectURL(new Blob(chunks,{type}));const a=document.createElement("a");a.href=downloadUrl.current;a.download="melior-product-4k."+(type.includes("mp4")?"mp4":"webm");a.click();setExportState(s("4K video ready.","Video 4K listo."))}cleanup()};
   exporting.current=()=>{finished=false;if(recorder?.state==="recording")recorder.stop();cleanup()};
   recorder.start();node.start();const start=mix.currentTime;const tick=()=>{const seconds=mix.currentTime-start;if(seconds>=FILM_SECONDS){finished=true;recorder.stop();return}render(seconds);id=requestAnimationFrame(tick)};id=requestAnimationFrame(tick);
  }catch{cleanup();setExportState(s("4K export isn't supported on this device.","La exportación 4K no es compatible con este dispositivo."))}
 }
 const playLabel=finished?s("Replay","Repetir"):playing?s("Pause","Pausar"):s("Play","Reproducir");
 const chapters=CHAPTERS.map(([id,en,sp])=>({id,label:s(en,sp),start:SCENES.find(x=>x.id===id).at[l]}));
 chapters.forEach((chapter,i)=>{chapter.end=chapters[i+1]?.start??FILM_SECONDS});
 const current=chapters.findLast(chapter=>position>=chapter.start)??chapters[0];
 return <figure className="product-film player">
  <audio ref={voice} src={filmAudio(language)} preload="none" onError={()=>{silent.current=true}}/>
  <div className="player-screen">
   <canvas ref={canvas} width={1920} height={1080} role="img" aria-label={s("Melior story film: from feeling overwhelmed to feeling present, with the app's main features.","Historia de Melior en video: de sentirse saturado a sentirse presente, con las funciones principales de la app.")}/>
   {!playing&&position===0&&<button type="button" className="player-start" onClick={toggle} aria-label={s("Play film with sound","Reproducir video con sonido")}><span><Play size={18} fill="currentColor" aria-hidden="true"/></span>{s("Watch the story","Ver la historia")}<small>{clock(FILM_SECONDS)}</small></button>}
   {scene.end&&<a className="film-cta" href="/beta">{s("Try Melior","Prueba Melior")}<ArrowRight size={16} aria-hidden="true"/></a>}
  </div>
  <p className="player-caption">{position>0&&!scene.end?scene.line[l]:""}</p>
  <div className="player-bar">
   <button type="button" className="player-main" onClick={toggle} aria-label={playLabel} title={playLabel}>{finished?<RotateCcw size={20}/>:playing?<Pause size={20} fill="currentColor"/>:<Play size={20} fill="currentColor"/>}</button>
   <div className="player-track">
    <input type="range" min={0} max={FILM_SECONDS} step={.1} value={position} onChange={e=>seek(Number(e.target.value))} aria-label={s("Video position","Posición del video")} aria-valuetext={s(Math.floor(position)+" of "+FILM_SECONDS+" seconds",Math.floor(position)+" de "+FILM_SECONDS+" segundos")}/>
    <span className="player-segments" aria-hidden="true">{chapters.map(c=><i key={c.id} style={{flexGrow:c.end-c.start,"--fill":Math.max(0,Math.min(1,(position-c.start)/(c.end-c.start)))*100+"%"}}/>)}</span>
   </div>
   <span className="player-time">{clock(position)}<span> / {clock(FILM_SECONDS)}</span></span>
   <button type="button" className="player-icon" onClick={()=>setMuted(v=>!v)} aria-label={muted?s("Turn sound on","Activar sonido"):s("Mute","Silenciar")} aria-pressed={!muted}>{muted?<VolumeX size={19}/>:<Volume2 size={19}/>}</button>
   {canExport&&<button type="button" className="player-icon player-export" disabled={rendering} onClick={exportUhd} aria-label={s("Export UHD video with audio","Exportar video UHD con audio")} title={s("Export UHD video with audio","Exportar video UHD con audio")}><Download size={18}/><span>4K</span></button>}
  </div>
  <div className="player-chapters" role="group" aria-label={s("Parts of the story","Partes de la historia")}>{chapters.map(c=><button type="button" key={c.id} aria-current={current.id===c.id?"true":undefined} onClick={()=>seek(c.start)}>{c.label}</button>)}</div>
  <details className="player-story"><summary>{s("Read the story","Leer la historia")}<ChevronDown size={16} aria-hidden="true"/></summary>{SCENES.filter(x=>x.line[l]).map(x=><p key={x.id}>{x.line[l]}</p>)}<p className="player-note">{s("Voice, music and illustrations were generated with AI. The dashboard is an illustrative demo.","La voz, la música y las ilustraciones se generaron con IA. El dashboard es una demostración ilustrativa.")}</p></details>
  <figcaption role="status">{exportState}</figcaption>
 </figure>
}
