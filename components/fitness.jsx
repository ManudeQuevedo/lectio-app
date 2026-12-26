"use client";
import {useState} from "react";
import {Plus,Settings2} from "@/components/icons";
import {Card} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Input,Select,Checkbox} from "@/components/ui/input";
import {Modal} from "@/components/ui/modal";
import {usePreferences} from "@/components/preferences";
import {recordSteps} from "@/lib/activity";
import {fitnessOf,setupFitness,saveFitnessDay,saveBody,clearFitness,weekInputs,weightTrend,measureChanges,fromStored,toStored,unitOf,TRACKABLE,MEASURES,GOALS,MIN_WEIGH_INS} from "@/lib/fitness";

const NAMES={kcal:["Calories","Calorías"],protein:["Protein","Proteína"],training:["Training","Entrenamiento"],steps:["Steps","Pasos"],sleepH:["Sleep","Sueño"],weight:["Weight","Peso"],measures:["Body measures","Medidas"],
 weightKg:["Weight","Peso"],waistCm:["Waist","Cintura"],hipCm:["Hips","Cadera"],chestCm:["Chest","Pecho"],armCm:["Arm","Brazo"],thighCm:["Thigh","Muslo"]};

// Weekly averages, oldest first. Empty weeks leave a gap instead of a made-up value.
function Trend({weeks,units,label}){
 const points=weeks.map((w,i)=>w.average===null?null:{i,y:fromStored("weightKg",w.average,units)}).filter(Boolean);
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
  attempt(()=>setupFitness(state,{tracking,units:form.get("units"),goals:Object.fromEntries(Object.keys(GOALS).map(k=>[k,form.get("goal-"+k)??f.goals[k]??""]))}),()=>setSetup(false));
 }
 const settings=<form className="grid gap-4" onSubmit={saveSetup}>
  <fieldset className="grid gap-2"><legend className="text-sm font-medium mb-2">{s("What do you want to track?","¿Qué quieres medir?")}</legend>{TRACKABLE.map(k=><label key={k} className="flex! flex-row! items-center gap-2"><Checkbox name="tracking" value={k} defaultChecked={f.consent?f.tracking.includes(k):["training","steps","sleepH","weight"].includes(k)}/>{NAMES[k][i]}</label>)}</fieldset>
  <label className="grid gap-1.5 text-sm">{s("Units","Unidades")}<Select name="units" defaultValue={units}><option value="metric">kg · cm</option><option value="imperial">lb · in</option></Select></label>
  <details><summary className="text-sm cursor-pointer">{s("Your own goals (optional)","Tus propias metas (opcional)")}</summary><div className="grid grid-cols-2 gap-2 mt-3">{Object.entries(GOALS).map(([k,[min,max]])=><label key={k} className="grid gap-1 text-sm">{NAMES[k][i]} <span className="text-xs text-muted-foreground">{k==="training"?s("days per week","días por semana"):k==="steps"?s("per day","al día"):unitOf(k,units)+" "+s("per day","al día")}</span><Input name={"goal-"+k} type="number" inputMode="decimal" step="any" min={min} max={max} defaultValue={f.goals[k]??""}/></label>)}</div><p className="text-xs text-muted-foreground mt-2">{s("Melior never calculates a target for you.","Melior nunca calcula una meta por ti.")}</p></details>
  {!f.consent&&<label className="flex! flex-row! items-start gap-2 text-sm"><Checkbox name="consent"/><span>{s("I agree to save this. Food, sleep, weight and measures may reveal health information. It is saved encrypted in your vault, goes into your backups and you can delete it.","Acepto que se guarde. Comida, sueño, peso y medidas pueden revelar información de salud. Se guarda cifrado en tu bóveda, entra en tus respaldos y puedes borrarlo.")} <a className="underline" href="/privacy" target="_blank" rel="noreferrer">{s("Privacy notice","Aviso de privacidad")}</a></span></label>}
  {error&&<p role="alert" className="text-sm">{error}</p>}
  <Button type="submit">{s("Save","Guardar")}</Button>
  {f.consent&&<Button type="button" variant="ghost" onClick={()=>{if(confirm(s("Delete everything FitnessOS saved? Workouts and steps stay.","¿Borrar todo lo que guardó FitnessOS? Tus entrenos y pasos se conservan.")))attempt(()=>clearFitness(state),()=>setSetup(false))}}>{s("Delete FitnessOS data","Borrar datos de FitnessOS")}</Button>}
 </form>;
 const modal=<Modal open={setup} title="FitnessOS" onClose={()=>setSetup(false)} closeLabel={s("Close","Cerrar")}>{setup&&settings}</Modal>;

 if(!f.consent)return <Card className="p-5"><h2 className="editorial-title text-2xl">FitnessOS</h2><p className="text-sm text-muted-foreground mt-2">{s("Log what you put in, see what changes. You choose what to track, and nothing is required.","Registra lo que haces y mira lo que cambia. Tú eliges qué medir y nada es obligatorio.")}</p><Button className="mt-3" onClick={()=>{setError("");setSetup(true)}}><Plus/>{s("Set up","Configurar")}</Button>{modal}</Card>;

 const has=k=>f.tracking.includes(k);
 const today=f.days.find(x=>x.date===date)||{},body=f.body.find(x=>x.date===date)||{};
 const steps=state.activity?.steps.find(x=>x.date===date)?.count;
 const dayKeys=["kcal","protein","sleepH"].filter(has),bodyKeys=[...(has("weight")?["weightKg"]:[]),...(has("measures")?MEASURES:[])];
 const shown=k=>{const x=today[k]??body[k];return x===undefined?"":fromStored(k,x,units)};
 // Only edited fields are written, so saving never turns a blank into a zero or re-rounds a stored value.
 function saveEntry(e){
  e.preventDefault();const inputs=[...e.currentTarget.querySelectorAll("input")].filter(x=>x.value!==x.defaultValue);
  const pick=keys=>Object.fromEntries(inputs.filter(x=>keys.includes(x.name)).map(x=>[x.name,toStored(x.name,x.value,units)]));
  attempt(()=>{
   let next=state;const d=pick(dayKeys),b=pick(bodyKeys),walked=inputs.find(x=>x.name==="steps");
   if(Object.keys(d).length)next=saveFitnessDay(next,date,d);
   if(Object.keys(b).length)next=saveBody(next,date,b);
   if(walked&&walked.value!=="")next=recordSteps(next,date,Number(walked.value));
   return next;
  });
 }
 const field=(k,value)=><label key={k} className="grid gap-1 text-sm">{NAMES[k][i]}{k!=="steps"&&" ("+unitOf(k,units)+")"}<Input name={k} type="number" inputMode="decimal" step={k==="steps"?1:"any"} min="0" defaultValue={value}/></label>;
 const rows=weekInputs(state,date),trend=weightTrend(state,date),measures=has("measures")?measureChanges(state,date):[];
 const weightText=x=>number(fromStored("weightKg",x,units))+" "+unitOf("weightKg",units);
 const change=x=>(x>0?"+":"")+number(x);
 const average=r=>r.key==="training"&&r.logged?r.logged+" "+s(r.logged===1?"day":"days",r.logged===1?"día":"días")+(r.goal?" / "+r.goal:""):r.average===null?s("No data","Sin datos"):number(Math.round(r.average*10)/10)+" "+unitOf(r.key,units)+(r.goal?" / "+number(r.goal):"")+" · "+r.logged+"/7";

 return <Card className="p-5 fitness-card">
  <div className="flex items-center justify-between gap-2"><h2 className="editorial-title text-2xl">FitnessOS</h2><Button variant="ghost" size="icon" aria-label={s("FitnessOS settings","Ajustes de FitnessOS")} onClick={()=>{setError("");setSetup(true)}}><Settings2/></Button></div>
  {(dayKeys.length>0||bodyKeys.length>0||has("steps")||has("training"))&&<form key={date} className="grid gap-3 mt-3" onSubmit={saveEntry}>
   <p className="text-xs text-muted-foreground">{s("Entry for","Registro del")} {shortDay(date)}. {s("Fill in only what you have.","Llena solo lo que tengas.")}</p>
   <div className="fitness-fields">{dayKeys.map(k=>field(k,shown(k)))}{has("steps")&&field("steps",steps??"")}{has("weight")&&field("weightKg",shown("weightKg"))}</div>
   {has("measures")&&<details><summary className="text-sm cursor-pointer">{s("Body measures","Medidas")}</summary><div className="fitness-fields mt-3">{MEASURES.map(k=>field(k,shown(k)))}</div></details>}
   {error&&!setup&&<p role="alert" className="text-sm">{error}</p>}
   <div className="flex flex-wrap gap-2">{(dayKeys.length>0||bodyKeys.length>0||has("steps"))&&<Button type="submit">{s("Save day","Guardar día")}</Button>}{has("training")&&<Button type="button" variant="outline" onClick={onWorkout}><Plus/>{s("Log workout","Registrar ejercicio")}</Button>}</div>
  </form>}
  {rows.length>0&&<section className="mt-5"><h3 className="font-serif text-xl">{s("This week","Esta semana")}</h3>{rows.map(r=><div key={r.key} className="fitness-row"><span>{NAMES[r.key][i]}</span><span className="fitness-dots" role="img" aria-label={r.logged+"/7 "+s("days logged","días registrados")}>{r.values.map((v,j)=><i key={j} data-on={v!==null}/>)}</span><strong>{average(r)}</strong></div>)}</section>}
  {has("weight")&&<section className="mt-5"><h3 className="font-serif text-xl">{s("Weight","Peso")}</h3>{trend.current.average===null?<p className="text-sm text-muted-foreground">{s("No weigh-ins this week.","Sin pesajes esta semana.")}</p>:<><strong className="activity-big">{weightText(trend.current.average)}</strong><p className="text-sm text-muted-foreground">{s("Weekly average","Promedio semanal")} · {trend.current.count} {s(trend.current.count===1?"weigh-in":"weigh-ins",trend.current.count===1?"pesaje":"pesajes")}</p><p className="text-sm">{trend.change===null?s(`To compare weeks, log ${MIN_WEIGH_INS} weigh-ins in each.`,`Para comparar semanas, registra ${MIN_WEIGH_INS} pesajes en cada una.`):change(fromStored("weightKg",trend.change,units))+" "+unitOf("weightKg",units)+" "+s("vs. the week before","vs. la semana anterior")}</p></>}<Trend weeks={trend.weeks} units={units} label={s("Weekly average weight, last 8 weeks","Peso promedio semanal, últimas 8 semanas")}/></section>}
  {measures.length>0&&<section className="mt-5"><h3 className="font-serif text-xl">{s("Measures","Medidas")}</h3>{measures.map(m=><div key={m.key} className="activity-list-row"><span>{NAMES[m.key][i]}</span><span className="text-right"><strong>{number(fromStored(m.key,m.latest.value,units))} {unitOf(m.key,units)}</strong><small className="block text-muted-foreground">{shortDay(m.latest.date)}{m.previous&&" · "+change(Math.round((fromStored(m.key,m.latest.value,units)-fromStored(m.key,m.previous.value,units))*10)/10)+" "+s("since","desde")+" "+shortDay(m.previous.date)}</small></span></div>)}</section>}
  {modal}
 </Card>;
}
