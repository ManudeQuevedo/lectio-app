"use client";
import {useEffect,useRef,useState} from "react";
import {Button} from "@/components/ui/button";
import {Select,Textarea} from "@/components/ui/input";

// The app's "Reflect and restart" step, working on sample answers. Nothing is saved or sent.
// [value, label, what was in your control, one small next step]; each pair is [en, es].
const causes=[
 ["energy",["Low energy","Poca energía"],["When I put my phone down.","Cuándo dejo el celular."],["I'll leave the book on my pillow.","Dejaré el libro sobre la almohada."]],
 ["time",["I didn't make time","No hice tiempo"],["When in the day I do it.","A qué hora del día lo hago."],["I'll read right after breakfast.","Leeré justo después de desayunar."]],
 ["distraction",["Distraction","Distracción"],["Where I keep my phone.","Dónde dejo el celular."],["My phone stays in another room.","El celular se queda en otro cuarto."]],
 ["difficulty",["The plan was too demanding","El plan era demasiado exigente"],["How much I ask of myself.","Cuánto me exijo."],["I'll read just one paragraph.","Leeré solo un párrafo."]]
];
export default function RestartDemo({s}){
 const [cause,setCause]=useState("energy"),[control,setControl]=useState(null),[next,setNext]=useState(null),[step,setStep]=useState("form");
 const [,,sampleControl,sampleNext]=causes.find(c=>c[0]===cause),root=useRef(null),moved=useRef(false);
 // Untouched fields follow the chosen cause and the page language; typed text stays.
 const controlText=control??s(...sampleControl),nextText=next??s(...sampleNext);
 // The form is replaced by the result (and back): keep keyboard users inside the sample.
 useEffect(()=>{if(moved.current)root.current.querySelector("select,button")?.focus({preventScroll:true})},[step]);
 const go=to=>{moved.current=true;setStep(to)};
 const reset=()=>{setCause("energy");setControl(null);setNext(null);go("form")};
 return <div ref={root} className="restart-demo" role="group" aria-label={s("Try “Reflect and restart”: sample answers, nothing is saved.","Prueba “Reflexiona y retoma”: respuestas de ejemplo, no se guarda nada.")}>
  {step==="form"?<form onSubmit={e=>{e.preventDefault();if(nextText.trim())go("saved")}}>
   <h3>{s("Reflect and restart","Reflexiona y retoma")}</h3>
   <p className="restart-lead">{s("Begin again. One difficult day does not define you.","Vuelve a empezar. Un día difícil no te define.")}</p>
   <label><span>{s("What got in your way?","¿Qué se interpuso?")}</span><Select value={cause} onChange={e=>setCause(e.target.value)}>{causes.map(([value,name])=><option key={value} value={value}>{s(...name)}</option>)}</Select></label>
   <label><span>{s("What was within your control?","¿Qué dependía de ti?")}</span><Textarea rows={2} maxLength={120} value={controlText} onChange={e=>setControl(e.target.value)}/></label>
   <label><span>{s("One small step at the next opportunity","Un pequeño paso en la próxima oportunidad")}</span><Textarea rows={2} maxLength={120} required value={nextText} onChange={e=>setNext(e.target.value)}/></label>
   <Button type="submit">{s("Save reset","Guardar regreso")}</Button>
  </form>:<div className="restart-result">
   <p className="restart-day">{s("The next day, in Today","Al día siguiente, en Hoy")}</p>
   <h3>{s("Read one page","Leer una página")}</h3>
   <p className="restart-lead">{s("Your small step","Tu pequeño paso")}: {nextText}</p>
   {step==="done"?<p className="restart-done" role="status">{s("Done. You picked it back up.","Listo. Lo retomaste.")}</p>:<Button type="button" onClick={()=>go("done")}>{s("Done","Hecho")}</Button>}
   <Button type="button" variant="ghost" onClick={reset}>{s("Try again","Probar de nuevo")}</Button>
  </div>}
 </div>
}
