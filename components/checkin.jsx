"use client";
import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {Modal} from "@/components/ui/modal";
import {Textarea} from "@/components/ui/input";
import {usePreferences} from "@/components/preferences";
import {HELP_LINES} from "@/lib/help-lines";
import {CARE_LIMIT} from "@/lib/care";
import {clock} from "@/lib/reading-plan";
import {MOODS,ACTIONS,actionsFor,moodsOf,acceptMoods,addMood,clearMoods,suggestsSupport} from "@/lib/checkin";

const ASKED="melior-mood-asked",OFF="melior-mood-off",DECLINED="melior-mood-no-history";
const get=key=>{try{return localStorage.getItem(key)}catch{return null}};
const put=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};

function Help({s}){
 return <div className="grid gap-3 sm:grid-cols-3">{HELP_LINES.map(c=><div key={c.country[0]}><h3 className="text-sm font-semibold">{s(...c.country)}</h3><ul className="text-xs">{c.lines.map(l=><li key={l.label}><a className="inline-flex min-h-11 items-center underline" href={l.href}>{s(...l.name)}: {l.label}</a></li>)}</ul></div>)}</div>;
}
function Timer({seconds,s}){
 const [end,setEnd]=useState(0),[now,setNow]=useState(0),left=end?Math.max(0,end-now):seconds*1000;
 useEffect(()=>{if(!end||left===0)return;const id=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(id)},[end,left===0]);
 return <div className="grid justify-items-center gap-2"><p className="text-5xl font-light tabular-nums" role="timer">{clock(left)}</p>
  {!end&&<Button variant="outline" onClick={()=>{const t=Date.now();setNow(t);setEnd(t+seconds*1000)}}>{s("Start","Iniciar")}</Button>}
  {end>0&&left===0&&<p role="status">{s("Time is complete","Tiempo cumplido")}</p>}</div>;
}

export default function CheckIn({state,onChange,date,onOpen}){
 const {language}=usePreferences(),s=(en,es)=>language==="es"?es:en;
 const [open,setOpen]=useState(false),[prompt,setPrompt]=useState(false),[step,setStep]=useState("pick"),[entry,setEntry]=useState(null),[index,setIndex]=useState(0),[notes,setNotes]=useState(""),[declined,setDeclined]=useState(true);
 useEffect(()=>{setPrompt(!get(OFF)&&get(ASKED)!==date);setDeclined(Boolean(get(DECLINED)))},[date]);
 const moods=moodsOf(state),asked=()=>{put(ASKED,date);setPrompt(false)};
 const start=(to="pick")=>{setStep(to);setEntry(null);setIndex(0);setNotes("");setOpen(true)};
 const save=(next,value)=>{if(moodsOf(next).consent)onChange(addMood(next,value))};
 function choose(mood){
  const now=new Date(),value={id:crypto.randomUUID(),mood,date,time:String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0"),after:""};
  setEntry({...value,list:actionsFor(mood,now.getHours())});setStep("act");asked();save(state,value);
 }
 function rate(after){
  const value={...entry,after};delete value.list;setEntry({...entry,after});save(state,value);
  if(after==="better"){setStep("end");return}
  if(index===0){setIndex(1);setNotes("");setStep("act")}else setStep("end");
 }
 const action=entry&&ACTIONS[entry.list[index]];
 const counts=Object.keys(MOODS).map(k=>[k,moods.entries.filter(x=>x.mood===k).length]).filter(([,n])=>n);
 return <div className="mx-auto mb-4 w-full max-w-2xl">
  {prompt?<Card className="grid gap-3 p-4 sm:p-5">
    <h2 className="editorial-title text-2xl">{s("How are you feeling?","¿Cómo te sientes?")}</h2>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{Object.entries(MOODS).map(([key,label])=><Button key={key} variant="outline" onClick={()=>{start();choose(key)}}>{s(...label)}</Button>)}</div>
    <div className="flex flex-wrap gap-2"><Button variant="ghost" size="sm" onClick={asked}>{s("Not now","Ahora no")}</Button><Button variant="ghost" size="sm" onClick={()=>{put(OFF,"1");setPrompt(false)}}>{s("Don't ask me again","No preguntar más")}</Button></div>
   </Card>:<Button variant="ghost" size="sm" onClick={()=>start()}>{s("How are you feeling?","¿Cómo te sientes?")}</Button>}
  {suggestsSupport(state,date)&&<p className="mt-2 text-sm text-muted-foreground">{s("Several of your recent days have been hard. Talking with a professional can help.","Varios de tus últimos días han sido difíciles. Hablar con un profesional puede ayudar.")} <button type="button" className="underline" onClick={()=>start("help")}>{s("Help lines","Líneas de ayuda")}</button></p>}
  <Modal open={open} onClose={()=>setOpen(false)} contentKey={step+index} title={s("How are you feeling?","¿Cómo te sientes?")}>
   <div className="grid gap-4">
    {step==="pick"&&<><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{Object.entries(MOODS).map(([key,label])=><Button key={key} variant="outline" onClick={()=>choose(key)}>{s(...label)}</Button>)}</div>
     {moods.consent&&<Button variant="ghost" size="sm" onClick={()=>setStep("history")}>{s("My history","Mi historial")}</Button>}</>}
    {step==="act"&&action&&<>
     <p className="text-xs text-muted-foreground">{s(...MOODS[entry.mood])}{index===1&&" · "+s("Try this instead","Prueba esto otro")}</p>
     <h3 className="editorial-title text-2xl">{s(...action.title)}</h3><p>{s(...action.text)}</p>
     {action.seconds&&<Timer key={entry.list[index]+index} seconds={action.seconds} s={s}/>}
     {action.notes&&<Textarea rows={5} aria-label={s(...action.title)} value={notes} onChange={e=>setNotes(e.target.value)}/>}
     {action.open&&<Button variant="secondary" onClick={()=>{setOpen(false);onOpen(action.open)}}>{action.open==="vent"?s("Open Let it out","Abrir Desahogo"):action.open==="journal"?s("Open my journal","Abrir mi diario"):s("Simplify today","Simplificar hoy")}</Button>}
     <div className="grid gap-2 border-t border-border pt-3"><p className="text-sm">{s("How are you now?","¿Cómo estás ahora?")}</p><div className="flex gap-2">{[["better","Better","Mejor"],["same","Same","Igual"],["worse","Worse","Peor"]].map(([key,en,es])=><Button key={key} variant="outline" onClick={()=>rate(key)}>{s(en,es)}</Button>)}</div></div>
    </>}
    {step==="end"&&<><p role="status">{entry?.after==="better"?s("Glad it helped.","Qué bueno que ayudó."):s("That's alright. You don't have to fix it right now.","Está bien. No tienes que resolverlo ahora.")}</p>
     {entry?.after==="worse"&&<Button variant="outline" onClick={()=>setStep("help")}>{s("See help lines","Ver líneas de ayuda")}</Button>}
     <Button onClick={()=>setOpen(false)}>{s("Done","Listo")}</Button></>}
    {step==="help"&&<><p>{s("You deserve support. If you are in immediate danger, call emergency services.","Mereces apoyo. Si hay peligro inmediato, llama a emergencias.")}</p><Help s={s}/></>}
    {step==="history"&&<>
     {counts.length?<><p className="text-sm">{counts.map(([k,n])=>s(...MOODS[k])+": "+n).join(" · ")}</p><ul className="max-h-60 overflow-y-auto text-sm">{moods.entries.slice(-30).reverse().map(x=><li key={x.id} className="border-t border-border py-2">{x.date} {x.time} · {s(...MOODS[x.mood])}{x.after&&" → "+s(...{better:["Better","Mejor"],same:["Same","Igual"],worse:["Worse","Peor"]}[x.after])}</li>)}</ul></>:<p className="text-sm text-muted-foreground">{s("Nothing saved yet.","Todavía no hay registros.")}</p>}
     <Button variant="outline" onClick={()=>{if(confirm(s("Delete your mood history and stop saving it?","¿Borrar tu historial de ánimo y dejar de guardarlo?"))){onChange(clearMoods(state),s("History deleted","Historial borrado"));setStep("pick")}}}>{s("Delete history and stop saving","Borrar historial y dejar de guardar")}</Button>
    </>}
    {(step==="act"||step==="end")&&!moods.consent&&!declined&&<div className="grid gap-2 border-t border-border pt-3"><p className="text-sm">{s("Do you want to keep a history? It may reveal health information. It is saved encrypted in your vault, goes into your backups and you can delete it.","¿Quieres guardar un historial? Puede revelar información de salud. Se guarda cifrado en tu bóveda, entra en tus respaldos y puedes borrarlo.")}</p><div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={()=>{const value={...entry};delete value.list;onChange(addMood(acceptMoods(state,date),value))}}>{s("I agree to save it","Acepto que se guarde")}</Button><Button variant="ghost" onClick={()=>{put(DECLINED,"1");setDeclined(true)}}>{s("No, don't save","No, sin guardar")}</Button></div></div>}
    {step!=="help"&&<Button variant="ghost" size="sm" onClick={()=>setStep("help")}>{s("I'm having a really hard time","La estoy pasando muy mal")}</Button>}
    <p className="text-xs text-muted-foreground">{s(...CARE_LIMIT)}</p>
   </div>
  </Modal>
 </div>;
}
