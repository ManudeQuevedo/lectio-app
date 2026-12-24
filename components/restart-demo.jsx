"use client";
import {useEffect,useRef,useState} from "react";
import {Button} from "@/components/ui/button";
import {Select,Textarea} from "@/components/ui/input";
import {REASONS,SENSITIVE,SENSITIVE_COPY,TINY_STEP,SUPPORT_NOTE} from "@/lib/restart";

// The app's "What happened?" step, working on sample answers. Nothing is saved or sent.
const names={time:["I didn't make time","No hice tiempo"],energy:["Low energy","Poca energía"],distraction:["I forgot or got distracted","Se me olvidó o me distraje"],
 family:["My family needed me","Mi familia me necesitaba"],stress:["Too much stress or anger","Mucho estrés o enojo"],grief:["I lost someone I love","Perdí a un ser querido"],
 lonely:["I feel alone","Siento soledad"],adrift:["I feel lost","Me siento sin rumbo"],unknown:["Something else","Otra cosa"]};
// The step each reason suggests, [en, es].
const samples={time:["I'll read right after breakfast.","Leeré justo después de desayunar."],energy:["I'll leave the book on my pillow.","Dejaré el libro sobre la almohada."],
 distraction:["I'll leave the book where I see it.","Dejaré el libro a la vista."],family:["I'll read a page once everyone is asleep.","Leeré una página cuando en casa todos duerman."],
 stress:["Three breaths, then I open the book.","Tres respiraciones y abro el libro."],unknown:["I'll just open the book.","Solo voy a abrir el libro."]};
export default function RestartDemo({s}){
 const [cause,setCause]=useState("family"),[next,setNext]=useState(null),[step,setStep]=useState("form");
 const root=useRef(null),moved=useRef(false),sensitive=SENSITIVE.includes(cause);
 // Untouched fields follow the chosen cause and the page language; typed text stays.
 const nextText=next??s(...(samples[cause]||TINY_STEP));
 // The form is replaced by the result (and back): keep keyboard users inside the sample.
 useEffect(()=>{if(moved.current)root.current.querySelector("select,button")?.focus({preventScroll:true})},[step]);
 const go=to=>{moved.current=true;setStep(to)};
 const reset=()=>{setCause("family");setNext(null);go("form")};
 return <div ref={root} className="restart-demo" role="group" aria-label={s("Try “What happened?”: sample answers, nothing is saved.","Prueba “¿Qué pasó?”: respuestas de ejemplo, no se guarda nada.")}>
  {step==="form"?<form onSubmit={e=>{e.preventDefault();if(nextText.trim())go("saved")}}>
   <h3>{s("What happened?","¿Qué pasó?")}</h3>
   <p className="restart-lead">{sensitive?s(...SENSITIVE_COPY[cause]):s("Pick up from here. One difficult day does not define you.","Sigue desde aquí. Un día difícil no te define.")}</p>
   <label><span>{s("What got in your way?","¿Qué se interpuso?")}</span><Select value={cause} onChange={e=>{setCause(e.target.value);setNext(null)}}>{REASONS.map(value=><option key={value} value={value}>{s(...names[value])}</option>)}</Select></label>
   {sensitive?<>
    <Button type="button" onClick={()=>go("rest")}>{s("Rest today","Descansar hoy")}</Button>
    <Button type="button" variant="secondary" onClick={()=>go("write")}>{s("Write for a while","Escribir un rato")}</Button>
    <Button type="button" variant="secondary" onClick={()=>{setNext(s(...TINY_STEP));go("saved")}}>{s("Do something very small","Hacer algo muy pequeño")}</Button>
    <p className="restart-support">{s(...SUPPORT_NOTE)} <a href="#help">{s("See lines","Ver líneas")}</a></p>
   </>:<>
    <label><span>{s("One small step at the next opportunity","Un pequeño paso en la próxima oportunidad")}</span><Textarea rows={2} maxLength={120} required value={nextText} onChange={e=>setNext(e.target.value)}/></label>
    <Button type="submit">{s("Save reset","Guardar regreso")}</Button>
   </>}
  </form>:<div className="restart-result">
   {step==="rest"?<p className="restart-done" role="status">{s("Resting today. That is part of the plan.","Hoy descansas. Eso también es parte del plan.")}</p>
   :step==="write"?<p className="restart-done" role="status">{s("In the app, this opens your private vent page.","En la app, esto abre tu página privada de desahogo.")}</p>
   :<><p className="restart-day">{s("The next day, in Today","Al día siguiente, en Hoy")}</p>
    <h3>{nextText}</h3>
    <p className="restart-lead">{s("Habit: Read one page","Hábito: Leer una página")}</p>
    {step==="done"?<p className="restart-done" role="status">{s("Done. You picked it back up.","Listo. Lo retomaste.")}</p>:<Button type="button" onClick={()=>go("done")}>{s("Done","Hecho")}</Button>}</>}
   <Button type="button" variant="ghost" onClick={reset}>{s("Try again","Probar de nuevo")}</Button>
  </div>}
 </div>
}
