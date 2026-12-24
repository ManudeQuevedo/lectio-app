"use client";
import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input,Select} from "@/components/ui/input";
import {Progress} from "@/components/ui/progress";
import {usePreferences} from "@/components/preferences";
import {bookPlan,planFor,saveBookPlan,validPlan,startTimer,remaining,pauseTimer,resumeTimer,clock} from "@/lib/reading-plan";

const TIMER_KEY="melior-reading-timer";
const load=()=>{try{const t=JSON.parse(localStorage.getItem(TIMER_KEY));return t&&typeof t.bookId==="string"&&Number.isFinite(t.minutes)?t:null}catch{return null}};
const store=t=>{try{t?localStorage.setItem(TIMER_KEY,JSON.stringify(t)):localStorage.removeItem(TIMER_KEY)}catch{}};

export default function ReadingGoal({state,book,day,onChange,onLog}){
 const {language}=usePreferences(),s=(en,es)=>language==="es"?es:en;
 const plan=planFor(state,book),own=Boolean(bookPlan(book));
 const [edit,setEdit]=useState(null),[timer,setTimer]=useState(null),[now,setNow]=useState(0);
 useEffect(()=>{const saved=load();setNow(Date.now());setTimer(saved?.bookId===book.id?saved:null)},[book.id]);
 const running=Boolean(timer)&&timer.left===null,left=timer?remaining(timer,now):0,finished=Boolean(timer)&&left===0;
 useEffect(()=>{if(!running||finished)return;const id=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(id)},[running,finished]);
 // Keep the screen on while counting, where the browser allows it.
 useEffect(()=>{if(!running||finished)return;let lock,live=true;navigator.wakeLock?.request("screen").then(x=>{if(live)lock=x;else x.release()}).catch(()=>{});return()=>{live=false;lock?.release().catch(()=>{})}},[running,finished]);
 useEffect(()=>{if(finished)navigator.vibrate?.(300)},[finished]);
 const set=next=>{setNow(Date.now());setTimer(next);store(next)};
 const pages=state.sessions.filter(x=>x.bookId===book.id&&x.date===day).reduce((n,x)=>n+x.pages,0);
 const draft=edit&&{kind:edit.kind,amount:Number(edit.amount),time:edit.time};
 return <section className="my-4 grid gap-3 rounded-xl border border-border p-4">
  <h3 className="text-sm font-medium">{own?s("Daily goal","Meta diaria"):s("Daily goal (general)","Meta diaria (general)")}</h3>
  <p className="editorial-title text-2xl font-tabular">{plan.kind==="minutes"?plan.amount+" min":pages+" / "+plan.amount+" "+s("pages today","páginas hoy")}</p>
  {plan.kind==="pages"&&<Progress value={Math.min(100,pages/plan.amount*100)}/>}
  {plan.time&&<p className="text-xs text-muted-foreground">{s("Reading time","Hora de lectura")}: {plan.time}. {s("The daily alert is sent by the iPhone app.","El aviso diario lo envía la app de iPhone.")}</p>}
  {plan.kind==="minutes"&&(finished?<div className="grid gap-2" role="status"><p className="font-medium">{s("Time is complete","Tiempo cumplido")}</p><div className="flex flex-wrap gap-2">{book.status!=="done"&&!book.pendingReflection&&<Button onClick={()=>{set(null);onLog()}}>{s("Log the page you reached","Registrar la página a la que llegaste")}</Button>}<Button variant="ghost" onClick={()=>set(null)}>{s("Done","Listo")}</Button></div></div>
   :timer?<div className="grid gap-2"><p className="text-center text-6xl font-light tabular-nums" role="timer">{clock(left)}</p><div className="flex justify-center gap-2"><Button onClick={()=>set(running?pauseTimer(timer):resumeTimer(timer))}>{running?s("Pause","Pausar"):s("Resume","Reanudar")}</Button><Button variant="outline" onClick={()=>set(null)}>{s("Cancel","Cancelar")}</Button></div></div>
   :<Button onClick={()=>set(startTimer(book.id,plan.amount))}>{s("Start countdown","Iniciar cuenta regresiva")}</Button>)}
  {edit?<form className="grid gap-3" onSubmit={e=>{e.preventDefault();if(!validPlan(draft))return;onChange(saveBookPlan(state,book.id,draft),s("Goal saved","Meta guardada"));setEdit(null)}}>
   <div className="grid gap-3 sm:grid-cols-3">
    <label className="grid gap-1 text-xs">{s("Goal type","Tipo de meta")}<Select value={edit.kind} onChange={e=>setEdit({...edit,kind:e.target.value,amount:e.target.value==="minutes"?30:20})}><option value="minutes">{s("Time","Tiempo")}</option><option value="pages">{s("Pages","Páginas")}</option></Select></label>
    <label className="grid gap-1 text-xs">{edit.kind==="minutes"?s("Minutes","Minutos"):s("Pages","Páginas")}<Input type="number" required min="1" max={edit.kind==="minutes"?240:1000} value={edit.amount} onChange={e=>setEdit({...edit,amount:e.target.value})}/></label>
    <label className="grid gap-1 text-xs">{s("Time of day (optional)","Hora (opcional)")}<Input type="time" value={edit.time} onChange={e=>setEdit({...edit,time:e.target.value})}/></label>
   </div>
   <div className="flex gap-2"><Button type="submit">{s("Save goal","Guardar meta")}</Button><Button type="button" variant="ghost" onClick={()=>setEdit(null)}>{s("Cancel","Cancelar")}</Button></div>
  </form>:<Button variant="ghost" size="sm" onClick={()=>setEdit({...plan})}>{s("Change goal or time for this book","Cambiar meta u hora de este libro")}</Button>}
 </section>;
}
