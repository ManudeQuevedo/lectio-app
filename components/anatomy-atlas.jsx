"use client";
import {useEffect,useRef,useState} from "react";
import {RotateCcw,RotateCw,Plus} from "@/components/icons";
import {PARTS,GROUP_PART,LEVELS,FOCUS,recommendations,startingLevel} from "@/lib/anatomy";

const SEX_KEY="melior-atlas-body";
export default function AnatomyAtlas({group,onGroup,language,gender,onLog}){
 const es=language==="es",i=es?1:0,s=(en,sp)=>es?sp:en;
 const box=useRef(null),scene=useRef(null),pick=useRef(null);
 const [sex,setSex]=useState(()=>{try{const saved=localStorage.getItem(SEX_KEY);if(saved==="male"||saved==="female")return saved}catch{}return gender==="woman"?"female":"male"});
 const [part,setPart]=useState(GROUP_PART[group]||"chest"),[style,setStyle]=useState("blueprint"),[skin,setSkin]=useState(false);
 const [mode,setMode]=useState("calisthenics"),[level,setLevel]=useState(null),[hover,setHover]=useState(null),[status,setStatus]=useState("loading"),[ready,setReady]=useState(false),[attempt,setAttempt]=useState(0);
 const activeLevel=level??startingLevel(part,sex);

 function choose(id,fly=true){setPart(id);setLevel(null);onGroup(PARTS[id].group);if(fly)scene.current?.focus(id)}
 useEffect(()=>{pick.current=id=>choose(id)});

 useEffect(()=>{
  let live=true;
  import("@/components/anatomy-scene").then(({createAnatomyScene})=>{
   if(!live)return;
   scene.current=createAnatomyScene(box.current,{onPick:id=>pick.current(id),onHover:setHover});setReady(true);
  }).catch(()=>live&&setStatus("error"));
  return()=>{live=false;scene.current?.dispose();scene.current=null};
 },[attempt]);
 useEffect(()=>{
  if(!ready||!scene.current)return;let live=true;
  scene.current.update({sex,style,skin,selected:part,hover:hover?.part??null}).then(()=>live&&setStatus("ready")).catch(()=>live&&setStatus("error"));
  return()=>{live=false};
 },[ready,sex,style,skin,part,hover?.part]);

 function body(next){if(next===sex)return;setStatus("loading");setSex(next);setLevel(null);try{localStorage.setItem(SEX_KEY,next)}catch{}}
 const chip=(on,label,action,key)=><button key={key??label} type="button" aria-pressed={on} onClick={action}>{label}</button>;
 const list=recommendations(part,mode,activeLevel);
 const focus=FOCUS[sex],focusLabel=sex==="female"?s("Common focus for women","Enfoque frecuente en mujeres"):s("Common focus for men","Enfoque frecuente en hombres");

 return <div className="atlas">
  <div className="atlas-stage-column">
   <div className="atlas-toolbar">
    <div role="group" aria-label={s("Body","Cuerpo")}>{chip(sex==="male",s("Man","Hombre"),()=>body("male"))}{chip(sex==="female",s("Woman","Mujer"),()=>body("female"))}</div>
    <div role="group" aria-label={s("Style","Estilo")}>{chip(style==="blueprint","Blueprint",()=>setStyle("blueprint"))}{chip(style==="anatomy",s("Anatomy","Anatomía"),()=>setStyle("anatomy"))}{chip(skin,s("Skin","Piel"),()=>setSkin(v=>!v))}</div>
   </div>
   <div className="atlas-stage">
    <div ref={box} className="atlas-canvas" role="img" aria-label={s("3D muscle model. Use the muscle buttons below to select without a pointer.","Modelo muscular 3D. Usa los botones de músculos para seleccionar sin puntero.")}/>
    {hover&&<span className="atlas-tooltip" style={{left:hover.x,top:hover.y}}>{PARTS[hover.part].name[i]}</span>}
    {status==="loading"&&<p className="atlas-status" role="status">{s("Loading anatomy…","Cargando anatomía…")}</p>}
    {status==="error"&&<div className="atlas-status" role="alert"><p>{s("The 3D model couldn't load. The muscle buttons still work.","No se pudo cargar el modelo 3D. Los botones de músculos siguen funcionando.")}</p><button type="button" onClick={()=>{setStatus("loading");setReady(false);setAttempt(n=>n+1)}}>{s("Retry","Reintentar")}</button></div>}
    <div className="atlas-camera">
     <button type="button" aria-label={s("Rotate left","Girar a la izquierda")} onClick={()=>scene.current?.turn(-Math.PI/6)}><RotateCcw size={16}/></button>
     <button type="button" aria-label={s("Rotate right","Girar a la derecha")} onClick={()=>scene.current?.turn(Math.PI/6)}><RotateCw size={16}/></button>
     <button type="button" aria-label={s("Zoom in","Acercar")} onClick={()=>scene.current?.zoom(.8)}>+</button>
     <button type="button" aria-label={s("Zoom out","Alejar")} onClick={()=>scene.current?.zoom(1.25)}>−</button>
     <button type="button" onClick={()=>scene.current?.view(0)}>{s("Front","Frente")}</button>
     <button type="button" onClick={()=>scene.current?.view(Math.PI)}>{s("Back","Espalda")}</button>
    </div>
   </div>
   <p className="atlas-hint">{s("Drag to rotate · pinch or scroll to zoom · two fingers or right-drag to move","Arrastra para girar · pellizca o usa la rueda para zoom · dos dedos o clic derecho para mover")}</p>
   <p className="atlas-hint">★ {focusLabel}. {s("Based on common goals, not anatomy: every muscle is for everyone.","Por objetivos comunes, no por anatomía: todos los músculos son para todos.")}</p>
   <div className="atlas-parts">{[...focus,...Object.keys(PARTS).filter(id=>!focus.includes(id))].map(id=>chip(part===id,(focus.includes(id)?"★ ":"")+PARTS[id].name[i],()=>choose(id),id))}</div>
   <p className="atlas-credit">{s("Anatomy","Anatomía")}: <a href="/models/ATTRIBUTION.md" target="_blank" rel="noreferrer">BodyParts3D © DBCLS, HuBMAP, MakeHuman, open-anatomy-3d (CC BY 4.0), {s("modified","modificado")}</a>. {s("Educational, not for diagnosis.","Educativo, no para diagnóstico.")}</p>
  </div>
  <section className="atlas-training" aria-live="polite">
   <h3 className="editorial-title text-3xl">{PARTS[part].name[i]}</h3>
   <p className="font-medium text-primary italic">{PARTS[part].latin}</p>
   {focus.includes(part)&&<p className="atlas-focus">★ {focusLabel}</p>}
   <div className="atlas-options" role="group" aria-label={s("Training type","Tipo de entrenamiento")}>{chip(mode==="calisthenics",s("Calisthenics","Calistenia"),()=>setMode("calisthenics"))}{chip(mode==="gym",s("Gym","Gimnasio"),()=>setMode("gym"))}</div>
   <div className="atlas-options" role="group" aria-label={s("Level","Nivel")}>{LEVELS.map((name,n)=>chip(activeLevel===n+1,name[i],()=>setLevel(n+1),n))}</div>
   <ol className="atlas-exercises">{list.map((x,n)=><li key={x.name[0]} data-match={n===0||undefined}><div className="min-w-0"><strong>{x.name[i]}</strong><small>{LEVELS[x.level-1][i]}{n===0?" · "+s("suggested for you","sugerido para ti"):""}</small><p>{x.cue[i]}</p></div><button type="button" aria-label={s("Log ","Registrar ")+x.name[i]} onClick={()=>onLog(x.name[i])}><Plus size={16}/></button></li>)}</ol>
   <p className="text-xs text-muted-foreground">{s("2–3 sets of 8–15 controlled reps, leaving 1–3 in reserve. The suggested level is only a starting point; change it to match you.","2–3 series de 8–15 repeticiones controladas, dejando 1–3 en reserva. El nivel sugerido es solo un punto de partida; cámbialo según tú.")}</p>
  </section>
 </div>;
}
