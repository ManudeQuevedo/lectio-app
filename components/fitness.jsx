"use client";
import {useState} from "react";
import {Plus,Settings2} from "@/components/icons";
import {Card} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Input,Select,Checkbox,Textarea} from "@/components/ui/input";
import {Modal} from "@/components/ui/modal";
import {usePreferences} from "@/components/preferences";
import {fitnessOf,setupFitness,saveDailyLog,saveBody,clearFitness,weekInputs,weightTrend,measureChanges,stepsOn,fromStored,toStored,unitOf,TRACKABLE,MEASURES,GOALS,TARGETS,NOTES_MAX,MIN_WEIGH_INS} from "@/lib/fitness";

const NAMES={calories:["Calories","Calorías"],protein_g:["Protein","Proteína"],training:["Training","Entrenamiento"],steps:["Steps","Pasos"],sleep_hours:["Sleep","Sueño"],weight:["Weight","Peso"],measures:["Body measures","Medidas"],
 waist:["Waist","Cintura"],hip:["Hips","Cadera"],chest:["Chest","Pecho"],arm:["Arm","Brazo"],thigh:["Thigh","Muslo"],training_sessions_per_week:["Training","Entrenamiento"]};
const GOAL_NAMES={lose_fat:["Lose fat","Perder grasa"],build_muscle:["Build muscle","Ganar músculo"],maintain:["Maintain","Mantener"]};

// Weekly averages, oldest first. Empty weeks leave a gap instead of a made-up value.
function Trend({weeks,units,label}){
 const points=weeks.map((w,i)=>w.average===null?null:{i,y:fromStored("weight",w.average,units)}).filter(Boolean);
 if(points.length<2)return null;
 const low=Math.min(...points.map(p=>p.y)),span=Math.max(...points.map(p=>p.y))-low||1;
 const at=p=>[8+p.i*(284/(weeks.length-1)),62-(p.y-low)/span*52];
 return <svg className="fitness-trend" viewBox="0 0 300 72" role="img" aria-label={label+": "+points.map(p=>Math.round(p.y*10)/10).join(", ")}>
  <polyline points={points.map(p=>at(p).join(",")).join(" ")}/>
  {points.map(p=><circle key={p.i} cx={at(p)[0]} cy={at(p)[1]} r="3.5"/>)}
 </svg>;
}

export default function Fitness({state,date,onChange,onWorkout}){
 const {language}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a,i=es?1:0,locale=es?"es-MX":"en-US";
 const f=fitnessOf(state),units=f.units,[setup,setSetup]=useState(false),[error,setError]=useState("");
 const number=x=>x.toLocaleString(locale,{maximumFractionDigits:1});
 const shortDay=d=>new Date(d+"T12:00:00").toLocaleDateString(locale,{month:"short",day:"numeric"});
 const attempt=(make,done)=>{try{onChange(make());setError("");done?.()}catch{setError(s("Check the values and try again.","Revisa los valores e intenta de nuevo."))}};

 function saveSetup(e){
  e.preventDefault();const form=new FormData(e.currentTarget),tracking=form.getAll("tracking");
  if(!tracking.length||!f.consent&&!form.get("consent")){setError(s("Choose at least one thing and accept to continue.","Elige al menos una cosa y acepta para continuar."));return}
  attempt(()=>setupFitness(state,{tracking,units:form.get("units"),goal:form.get("goal"),targets:Object.fromEntries(Object.keys(TARGETS).map(k=>[k,form.get("target-"+k)??f.targets[k]??""]))}),()=>setSetup(false));
 }
 const settings=<form className="grid gap-4" onSubmit={saveSetup}>
  <fieldset className="grid gap-2"><legend className="text-sm font-medium mb-2">{s("What do you want to track?","¿Qué quieres medir?")}</legend>{TRACKABLE.map(k=><label key={k} className="flex! flex-row! items-center gap-2"><Checkbox name="tracking" value={k} defaultChecked={f.consent?f.tracking.includes(k):["training","steps","sleep_hours","weight"].includes(k)}/>{NAMES[k][i]}</label>)}</fieldset>
  <label className="grid gap-1.5 text-sm">{s("Units","Unidades")}<Select name="units" defaultValue={units}><option value="metric">kg · cm</option><option value="imperial">lb · in</option></Select></label>
  <label className="grid gap-1.5 text-sm">{s("Your goal","Tu objetivo")}<Select name="goal" defaultValue={f.goal||""}><option value="">{s("Prefer not to choose","Prefiero no elegir")}</option>{GOALS.map(k=><option key={k} value={k}>{GOAL_NAMES[k][i]}</option>)}</Select></label>
  <details><summary className="text-sm cursor-pointer">{s("Your own targets (optional)","Tus propias metas (opcional)")}</summary><div className="grid grid-cols-2 gap-2 mt-3">{Object.entries(TARGETS).map(([k,[min,max]])=><label key={k} className="grid gap-1 text-sm">{NAMES[k][i]} <span className="text-xs text-muted-foreground">{k==="training_sessions_per_week"?s("sessions per week","sesiones por semana"):k==="steps"?s("per day","al día"):unitOf(k,units)+" "+s("per day","al día")}</span><Input name={"target-"+k} type="number" inputMode="decimal" step="any" min={min} max={max} defaultValue={f.targets[k]??""}/></label>)}</div><p className="text-xs text-muted-foreground mt-2">{s("Melior never calculates a target for you.","Melior nunca calcula una meta por ti.")}</p></details>
  {!f.consent&&<label className="flex! flex-row! items-start gap-2 text-sm"><Checkbox name="consent"/><span>{s("I agree to save this. Food, sleep, weight and measures may reveal health information. It is saved encrypted in your vault, goes into your backups and you can delete it.","Acepto que se guarde. Comida, sueño, peso y medidas pueden revelar información de salud. Se guarda cifrado en tu bóveda, entra en tus respaldos y puedes borrarlo.")} <a className="underline" href="/privacy" target="_blank" rel="noreferrer">{s("Privacy notice","Aviso de privacidad")}</a></span></label>}
  {error&&<p role="alert" className="text-sm">{error}</p>}
  <Button type="submit">{s("Save","Guardar")}</Button>
  {f.consent&&<Button type="button" variant="ghost" onClick={()=>{if(confirm(s("Delete everything FitnessOS saved? Workouts and steps stay.","¿Borrar todo lo que guardó FitnessOS? Tus entrenos y pasos se conservan.")))attempt(()=>clearFitness(state),()=>setSetup(false))}}>{s("Delete FitnessOS data","Borrar datos de FitnessOS")}</Button>}
 </form>;
 const modal=<Modal open={setup} title="FitnessOS" onClose={()=>setSetup(false)} closeLabel={s("Close","Cerrar")}>{setup&&settings}</Modal>;

 if(!f.consent)return <Card className="p-5"><h2 className="editorial-title text-2xl">FitnessOS</h2><p className="text-sm text-muted-foreground mt-2">{s("Log what you put in, see what changes. You choose what to track, and nothing is required.","Registra lo que haces y mira lo que cambia. Tú eliges qué medir y nada es obligatorio.")}</p><Button className="mt-3" onClick={()=>{setError("");setSetup(true)}}><Plus/>{s("Set up","Configurar")}</Button>{modal}</Card>;

 const has=k=>f.tracking.includes(k);
 const log=f.daily_logs[date]||{},body=f.body_metrics.find(x=>x.date===date)||{};
 const workouts=(state.activity?.workouts||[]).filter(x=>x.date===date).length;
 const dayKeys=["calories","protein_g","sleep_hours","steps"].filter(has),bodyKeys=[...(has("weight")?["weight"]:[]),...(has("measures")?MEASURES:[])];
 // What each field starts with. Only edited fields are written, so saving never turns a blank into a zero.
 const initial={...Object.fromEntries(dayKeys.map(k=>[k,k==="steps"?stepsOn(state,date)??"":log[k]??""])),...Object.fromEntries(bodyKeys.map(k=>[k,body[k]===undefined?"":fromStored(k,body[k],units)])),trained:log.trained===undefined?"":String(log.trained),notes:log.notes||"",bodyNotes:body.notes||""};
 function saveEntry(e){
  e.preventDefault();const edited=Object.fromEntries([...new FormData(e.currentTarget)].filter(([k,v])=>v!==String(initial[k])));
  const pick=keys=>Object.fromEntries(keys.filter(k=>k in edited).map(k=>[k,toStored(k,edited[k],units)]));
  attempt(()=>{
   let next=state;const d=pick(dayKeys),b=pick(bodyKeys);
   if("trained" in edited)d.trained=edited.trained===""?"":edited.trained==="true";
   if("notes" in edited)d.notes=edited.notes;
   if("bodyNotes" in edited)b.notes=edited.bodyNotes;
   if(Object.keys(d).length)next=saveDailyLog(next,date,d);
   if(Object.keys(b).length)next=saveBody(next,date,b);
   return next;
  });
 }
 const field=k=><label key={k} className="grid gap-1 text-sm">{NAMES[k][i]}{k!=="steps"&&" ("+unitOf(k,units)+")"}<Input name={k} type="number" inputMode="decimal" step={k==="steps"?1:"any"} min="0" defaultValue={initial[k]}/></label>;
 const rows=weekInputs(state,date),trend=weightTrend(state,date),measures=has("measures")?measureChanges(state,date):[];
 const weightText=x=>number(fromStored("weight",x,units))+" "+unitOf("weight",units);
 const change=x=>(x>0?"+":"")+number(x);
 const average=r=>{
  if(!r.logged)return s("No data","Sin datos");
  if(r.key==="training")return r.total+(r.target?" / "+r.target:"")+" "+s(r.total===1&&!r.target?"session":"sessions",r.total===1&&!r.target?"sesión":"sesiones");
  return number(Math.round(r.average*10)/10)+" "+unitOf(r.key,units)+(r.target?" / "+number(r.target):"")+" · "+r.logged+"/7";
 };

 return <Card className="p-5 fitness-card">
  <div className="flex items-center justify-between gap-2"><h2 className="editorial-title text-2xl">FitnessOS</h2><Button variant="ghost" size="icon" aria-label={s("FitnessOS settings","Ajustes de FitnessOS")} onClick={()=>{setError("");setSetup(true)}}><Settings2/></Button></div>
  {f.goal&&<p className="text-sm text-muted-foreground">{s("Your goal","Tu objetivo")}: {GOAL_NAMES[f.goal][i]}</p>}
  {(dayKeys.length>0||bodyKeys.length>0||has("training"))&&<form key={date} className="grid gap-3 mt-3" onSubmit={saveEntry}>
   <p className="text-xs text-muted-foreground">{s("Entry for","Registro del")} {shortDay(date)}. {s("Fill in only what you have.","Llena solo lo que tengas.")}</p>
   <div className="fitness-fields">{dayKeys.map(field)}{has("weight")&&field("weight")}{has("training")&&<label className="grid gap-1 text-sm">{s("Trained?","¿Entrenaste?")}{workouts?<Input value={s("Yes, logged","Sí, registrado")} disabled readOnly/>:<Select name="trained" defaultValue={initial.trained}><option value="">—</option><option value="true">{s("Yes","Sí")}</option><option value="false">No</option></Select>}</label>}</div>
   {has("measures")&&<details><summary className="text-sm cursor-pointer">{s("Body measures","Medidas")}</summary><div className="fitness-fields mt-3">{MEASURES.map(field)}</div></details>}
   <details><summary className="text-sm cursor-pointer">{s("Notes","Notas")}</summary><div className="grid gap-3 mt-3"><label className="grid gap-1 text-sm">{s("About the day","Sobre el día")}<Textarea name="notes" rows={2} maxLength={NOTES_MAX} defaultValue={initial.notes}/></label>{bodyKeys.length>0&&<label className="grid gap-1 text-sm">{s("About your body","Sobre tu cuerpo")}<Textarea name="bodyNotes" rows={2} maxLength={NOTES_MAX} defaultValue={initial.bodyNotes}/></label>}</div></details>
   {error&&!setup&&<p role="alert" className="text-sm">{error}</p>}
   <div className="flex flex-wrap gap-2"><Button type="submit">{s("Save day","Guardar día")}</Button>{has("training")&&<Button type="button" variant="outline" onClick={onWorkout}><Plus/>{s("Log workout","Registrar ejercicio")}</Button>}</div>
  </form>}
  {rows.length>0&&<section className="mt-5"><h3 className="font-serif text-xl">{s("This week","Esta semana")}</h3>{rows.map(r=><div key={r.key} className="fitness-row"><span>{NAMES[r.key][i]}</span><span className="fitness-dots" role="img" aria-label={r.logged+"/7 "+s("days logged","días registrados")}>{r.values.map((v,j)=><i key={j} data-on={r.key==="training"?v>0:v!==null}/>)}</span><strong>{average(r)}</strong></div>)}</section>}
  {has("weight")&&<section className="mt-5"><h3 className="font-serif text-xl">{s("Weight","Peso")}</h3>{trend.current.average===null?<p className="text-sm text-muted-foreground">{s("No weigh-ins this week.","Sin pesajes esta semana.")}</p>:<><strong className="activity-big">{weightText(trend.current.average)}</strong><p className="text-sm text-muted-foreground">{s("Weekly average","Promedio semanal")} · {trend.current.count} {s(trend.current.count===1?"weigh-in":"weigh-ins",trend.current.count===1?"pesaje":"pesajes")}</p><p className="text-sm">{trend.change===null?s(`To compare weeks, log ${MIN_WEIGH_INS} weigh-ins in each.`,`Para comparar semanas, registra ${MIN_WEIGH_INS} pesajes en cada una.`):change(fromStored("weight",trend.change,units))+" "+unitOf("weight",units)+" "+s("vs. the week before","vs. la semana anterior")}</p></>}<Trend weeks={trend.weeks} units={units} label={s("Weekly average weight, last 8 weeks","Peso promedio semanal, últimas 8 semanas")}/></section>}
  {measures.length>0&&<section className="mt-5"><h3 className="font-serif text-xl">{s("Measures","Medidas")}</h3>{measures.map(m=><div key={m.key} className="activity-list-row"><span>{NAMES[m.key][i]}</span><span className="text-right"><strong>{number(fromStored(m.key,m.latest.value,units))} {unitOf(m.key,units)}</strong><small className="block text-muted-foreground">{shortDay(m.latest.date)}{m.previous&&" · "+change(Math.round((fromStored(m.key,m.latest.value,units)-fromStored(m.key,m.previous.value,units))*10)/10)+" "+s("since","desde")+" "+shortDay(m.previous.date)}</small></span></div>)}</section>}
  {modal}
 </Card>;
}
