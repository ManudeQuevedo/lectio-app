"use client";
import {useEffect,useRef,useState} from "react";
import {Button} from "@/components/ui/button";
import {Textarea} from "@/components/ui/input";

// The app's "Reflect and restart" step, working on sample answers. Nothing is saved or sent.
// [value, label, what was in your control, one small next step]; each pair is [en, es].
const causes=[
 ["family",["My family needed me","Mi familia me necesitaba"],["When I save five minutes for myself.","A qué hora me guardo cinco minutos."],["I'll read a page once everyone is asleep.","Leeré una página cuando en casa todos duerman."]],
 ["grief",["I lost someone I love","Perdí a un ser querido"],["Not what happened. How I treat myself today.","Lo que pasó, no. Cómo me trato hoy, sí."],["Today I'll just open the book.","Hoy solo voy a abrir el libro."]],
 ["adrift",["I feel lost","Me siento sin rumbo"],["Doing one small thing.","Hacer una sola cosa pequeña."],["I'll read one paragraph, that's all.","Leeré un párrafo y ya."]],
 ["stress",["Too much stress","Mucho estrés"],["Taking one thing off the list.","Quitar una cosa de la lista."],["Three breaths, then I open the book.","Tres respiraciones y abro el libro."]],
 ["anger",["I got angry","Me enojé"],["What I do after the anger.","Lo que hago después del enojo."],["I'll walk for five minutes, then read.","Caminaré cinco minutos y luego leeré."]],
 ["lonely",["I feel alone","Siento soledad"],["Reaching out to someone.","Buscar a alguien."],["I'll message someone I trust.","Le escribiré a alguien de confianza."]],
 ["energy",["Low energy","Poca energía"],["When I put my phone down.","Cuándo dejo el celular."],["I'll leave the book on my pillow.","Dejaré el libro sobre la almohada."]],
 ["time",["I didn't make time","No hice tiempo"],["When in the day I do it.","A qué hora del día lo hago."],["I'll read right after breakfast.","Leeré justo después de desayunar."]]
];
export default function RestartDemo({s}){
 const [cause,setCause]=useState("family"),[control,setControl]=useState(null),[next,setNext]=useState(null),[step,setStep]=useState("form");
 const [,,sampleControl,sampleNext]=causes.find(c=>c[0]===cause),root=useRef(null),moved=useRef(false);
 // Untouched fields follow the chosen cause and the page language; typed text stays.
 const controlText=control??s(...sampleControl),nextText=next??s(...sampleNext);
 // The form is replaced by the result (and back): keep keyboard users inside the sample.
 useEffect(()=>{if(moved.current)root.current.querySelector("button")?.focus({preventScroll:true})},[step]);
 const go=to=>{moved.current=true;setStep(to)};
 const reset=()=>{setCause("family");setControl(null);setNext(null);go("form")};
 return <div ref={root} className="restart-demo" role="group" aria-label={s("Try “Reflect and restart”: sample answers, nothing is saved.","Prueba “Reflexiona y retoma”: respuestas de ejemplo, no se guarda nada.")}>
  {step==="form"?<form onSubmit={e=>{e.preventDefault();if(nextText.trim())go("saved")}}>
   <h3>{s("Reflect and restart","Reflexiona y retoma")}</h3>
   <p className="restart-lead">{s("Begin again. One difficult day does not define you.","Vuelve a empezar. Un día difícil no te define.")}</p>
   <fieldset className="restart-causes"><legend>{s("What got in your way?","¿Qué se interpuso?")}</legend>{causes.map(([value,name])=><button type="button" key={value} aria-pressed={cause===value} onClick={()=>setCause(value)}>{s(...name)}</button>)}</fieldset>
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
