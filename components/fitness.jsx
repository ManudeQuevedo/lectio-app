"use client";
import {useState} from "react";
import {Plus,Check} from "@/components/icons";
import {Card} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Input,Select,Checkbox,Textarea} from "@/components/ui/input";
import {Progress} from "@/components/ui/progress";
import {usePreferences} from "@/components/preferences";
import {fitnessOf,setupFitness,saveDailyLog,saveBody,clearFitness,weekInputs,weightTrend,measureChanges,stepsOn,sessionsOn,loggedDays,weightDirection,fromStored,toStored,unitOf,TRACKABLE,MEASURES,GOALS,TARGETS,NOTES_MAX,MIN_WEIGH_INS,HEIGHT,bodyMassIndex,commitmentOf,saveFitnessCommitment,stopFitnessCommitment,keptDays,reviewOf,lastAdjustment,saveFitnessReview} from "@/lib/fitness";
import {activeHabits,markHabit,habitLog,needsReturn} from "@/lib/life";
import {weekDays} from "@/lib/activity";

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

function useFitness(state){
 const {language}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a,locale=es?"es-MX":"en-US";
 const f=fitnessOf(state);
 return {s,i:es?1:0,locale,f,units:f.units,has:k=>f.tracking.includes(k),
  number:x=>x.toLocaleString(locale,{maximumFractionDigits:1}),
  shortDay:d=>new Date(d+"T12:00:00").toLocaleDateString(locale,{month:"short",day:"numeric"})};
}
const failed=s=>s("Check the values and try again.","Revisa los valores e intenta de nuevo.");
const bar=(value,target,label)=>target&&value!==""&&value!==null?<Progress value={Number(value)/target*100} aria-label={label}/>:null;

// The quick log for one day. It holds only what the person edits, so saving never turns a blank into a zero.
export function FitnessToday({state,date,today,onChange,onSetup,onWorkout}){
 const {s,i,f,units,has,number,shortDay}=useFitness(state),[draft,setDraft]=useState({}),[message,setMessage]=useState("");
 if(!f.consent)return <Card className="p-5"><h2 className="editorial-title text-2xl">FitnessOS</h2><p className="text-sm text-muted-foreground mt-2">{s("Log calories, protein, training, steps and sleep in one place. You choose what to track and what you commit to.","Registra calorías, proteína, entrenamiento, pasos y sueño en un solo lugar. Tú eliges qué medir y a qué te comprometes.")}</p><Button className="mt-3" onClick={onSetup}><Plus/>{s("Set up","Configurar")}</Button></Card>;
 const log=f.daily_logs[date]||{},numeric=["calories","protein_g","steps","sleep_hours"].filter(has);
 const workouts=(state.activity?.workouts||[]).filter(x=>x.date===date).length;
 const initial={...Object.fromEntries(numeric.map(k=>[k,String(k==="steps"?stepsOn(state,date)??"":log[k]??"")])),trained:log.trained===undefined?"":String(log.trained),notes:log.notes||""};
 const value=k=>draft[k]??initial[k];
 const edit=(k,v)=>{setDraft(d=>({...d,[k]:v}));setMessage("")};
 const dirty=Object.keys(draft).some(k=>draft[k]!==initial[k]);
 function save(e){
  e.preventDefault();
  const patch=Object.fromEntries(Object.entries(draft).filter(([k,v])=>v!==initial[k]).map(([k,v])=>[k,k==="trained"?(v===""?"":v==="true"):v]));
  try{onChange(saveDailyLog(state,date,patch));setDraft({});setMessage(s("Saved.","Guardado."))}catch{setMessage(failed(s))}
 }
 const trained=workouts>0||value("trained")==="true";
 const week=weekInputs(state,date).find(r=>r.key==="training");
 const sessions=(week?.total||0)-(sessionsOn(state,date)||0)+(workouts||Number(trained));
 const target=f.targets.training_sessions_per_week;
 return <Card className="p-5"><h2 className="editorial-title text-2xl">{date===today?s("Today","Hoy"):shortDay(date)}</h2><p className="text-sm text-muted-foreground">{s("Fill in only what you have.","Llena solo lo que tengas.")}</p>
  <form className="grid gap-4 mt-4" onSubmit={save}>
   {has("training")&&<div className="grid gap-1.5"><div className="flex items-center justify-between gap-3"><span className="text-sm">{s("Trained today?","¿Entrenaste?")}{workouts>0&&<small className="block text-muted-foreground">{s("Logged in your workouts","Ya está en tus entrenos")}</small>}</span><Button type="button" variant={trained?"default":"outline"} aria-pressed={trained} disabled={workouts>0} onClick={()=>edit("trained",trained?"false":"true")}>{trained&&<Check/>}{trained?s("Yes","Sí"):s("Not logged","Sin registrar")}</Button></div>{target?<><Progress value={sessions/target*100} aria-label={s("Sessions this week","Sesiones esta semana")}/><small className="text-muted-foreground">{sessions} / {target} {s("sessions this week","sesiones esta semana")}</small></>:null}</div>}
   {numeric.map(k=><div key={k} className="grid gap-1.5"><label className="grid gap-1 text-sm"><span className="flex justify-between gap-2">{NAMES[k][i]}{k!=="steps"&&" ("+unitOf(k,units)+")"}<small className="text-muted-foreground">{f.targets[k]?s("target ","meta ")+number(f.targets[k]):s("no target","sin meta")}</small></span><Input name={k} type="number" inputMode="decimal" step={k==="steps"?1:"any"} min="0" value={value(k)} onChange={e=>edit(k,e.target.value)}/></label>{bar(value(k),f.targets[k],NAMES[k][i])}</div>)}
   <details><summary className="text-sm cursor-pointer">{s("Note","Nota")}</summary><Textarea className="mt-2" name="notes" rows={2} maxLength={NOTES_MAX} aria-label={s("Note about the day","Nota del día")} value={value("notes")} onChange={e=>edit("notes",e.target.value)}/></details>
   <div className="flex flex-wrap items-center gap-2"><Button type="submit" disabled={!dirty}>{s("Save","Guardar")}</Button>{has("training")&&<Button type="button" variant="outline" onClick={onWorkout}><Plus/>{s("Add workout details","Detallar entrenamiento")}</Button>}<span role="status" className="text-sm text-muted-foreground">{message}</span></div>
  </form></Card>;
}

// One non-negotiable, decided ahead: when, what, and the smallest version for a hard day.
export function FitnessCommitment({state,date,onChange}){
 const {s,f}=useFitness(state),[message,setMessage]=useState(""),[picked,setPicked]=useState("");
 if(!f.consent)return null;
 const habit=commitmentOf(state),habits=activeHabits(state),full=habits.length>=3;
 const attempt=make=>{try{onChange(make());setMessage("")}catch{setMessage(failed(s))}};
 if(!habit){
  const create=!full&&!picked;
  return <Card className="p-5"><h2 className="editorial-title text-2xl">{s("My commitment","Mi compromiso")}</h2><p className="text-sm text-muted-foreground">{s("Decide it once, so you don’t have to decide it every morning.","Decídelo una vez, para no decidirlo cada mañana.")}</p>
   <form className="grid gap-3 mt-4" onSubmit={e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.currentTarget));attempt(()=>saveFitnessCommitment(state,create?v:{habitId:picked||habits[0].id}))}}>
    {habits.length>0&&<label className="grid gap-1 text-sm">{s("Use a habit you already have","Usa un hábito que ya tienes")}<Select value={full?picked||habits[0].id:picked} onChange={e=>setPicked(e.target.value)}>{!full&&<option value="">{s("No, make a new one","No, crear uno nuevo")}</option>}{habits.map(h=><option key={h.id} value={h.id}>{h.title}</option>)}</Select></label>}
    {full&&<p className="text-xs text-muted-foreground">{s("You already have three active habits. Pick one, or pause one in Habits.","Ya tienes tres hábitos activos. Elige uno o pausa uno en Hábitos.")}</p>}
    {create&&<><label className="grid gap-1 text-sm">{s("When","Cuándo")}<Input name="cue" required maxLength={200} placeholder={s("After I get up","Después de levantarme")}/></label>
     <label className="grid gap-1 text-sm">{s("What I will do","Qué voy a hacer")}<Input name="title" required maxLength={100} placeholder={s("Put on gym clothes and go","Me pongo la ropa de gym y salgo")}/></label>
     <label className="grid gap-1 text-sm">{s("On a hard day, at least","En un día malo, mínimo")}<Input name="minimum" required maxLength={200} placeholder={s("10 minutes","10 minutos")}/></label></>}
    <div className="flex items-center gap-2"><Button type="submit">{s("I commit","Me comprometo")}</Button><span role="status" className="text-sm">{message}</span></div>
   </form></Card>;
 }
 const log=habitLog(state,habit.id,date),open=habit.periods.some(p=>p.start<=date&&(p.end===null||date<=p.end));
 const done=log?.status==="target"?s("Done. You kept your word.","Hecho. Cumpliste tu palabra."):log?.status==="minimum"?s("Minimum done. It counts.","Mínimo hecho. Cuenta."):"";
 const adjustment=lastAdjustment(state,date);
 return <Card className="p-5"><h2 className="editorial-title text-2xl">{s("My commitment","Mi compromiso")}</h2>
  <p className="text-sm text-muted-foreground mt-2">{habit.cue}</p><p className="font-medium">{habit.title}</p><p className="text-sm">{s("Hard day: ","Día malo: ")}{habit.minimum}</p>
  {adjustment&&<p className="text-sm mt-2">{s("Your adjustment: ","Tu ajuste: ")}{adjustment}</p>}
  {open&&needsReturn(state,habit,date)&&<p className="text-sm mt-2">{s("Yesterday did not happen. Today is for coming back, even with the minimum.","Ayer no quedó. Hoy toca volver, aunque sea con el mínimo.")}</p>}
  {done?<p role="status" className="mt-3 font-medium">{done}</p>:open&&<div className="flex flex-wrap gap-2 mt-3"><Button onClick={()=>attempt(()=>markHabit(state,habit.id,"target",{},date))}><Check/>{s("Done","Hecho")}</Button><Button variant="outline" onClick={()=>attempt(()=>markHabit(state,habit.id,"minimum",{},date))}>{s("I did the minimum","Hice el mínimo")}</Button></div>}
  <div className="flex items-center gap-2 mt-2"><Button variant="ghost" size="sm" onClick={()=>attempt(()=>stopFitnessCommitment(state))}>{s("Change commitment","Cambiar compromiso")}</Button><span role="status" className="text-sm">{message}</span></div>
 </Card>;
}

function WeeklyReview({state,date,onChange}){
 const {s,f}=useFitness(state),[message,setMessage]=useState("");
 const habit=commitmentOf(state),review=reviewOf(state,date),kept=keptDays(state,date),target=f.targets.training_sessions_per_week;
 function save(e){
  e.preventDefault();
  try{onChange(saveFitnessReview(state,Object.fromEntries(new FormData(e.currentTarget)),date));setMessage(s("Saved.","Guardado."))}catch{setMessage(failed(s))}
 }
 return <Card className="p-5"><h2 className="editorial-title text-2xl">{s("Weekly review","Revisión de la semana")}</h2>
  {habit&&<p className="text-sm mt-2">{s(`You kept your commitment ${kept} ${kept===1?"day":"days"} this week.`,`Cumpliste tu compromiso ${kept} ${kept===1?"día":"días"} esta semana.`)}{target?" "+s(`Your training goal is ${target}.`,`Tu meta de entrenos es ${target}.`):""}</p>}
  <form className="grid gap-3 mt-3" onSubmit={save}>
   <label className="grid gap-1 text-sm">{s("What got in the way?","¿Qué se atravesó?")}<Textarea name="blocker" rows={2} maxLength={NOTES_MAX} defaultValue={review?.blocker||""}/></label>
   <label className="grid gap-1 text-sm">{s("What will you adjust?","¿Qué vas a ajustar?")}<Textarea name="adjustment" rows={2} maxLength={NOTES_MAX} defaultValue={review?.adjustment||""}/></label>
   <div className="flex items-center gap-2"><Button type="submit">{s("Save review","Guardar revisión")}</Button><span role="status" className="text-sm">{message}</span></div>
  </form></Card>;
}
export {WeeklyReview};

const DIRECTION={toward:["In the direction of your goal.","Va en la dirección de tu objetivo."],steady:["Steady this week.","Estable esta semana."],away:["It moved the other way this week. One week does not set the trend.","Esta semana se movió hacia otro lado. Una semana no define la tendencia."]};

// [state, one thing to do]
const BMI={
 low:[["Your body may need more fuel","Tu cuerpo podría necesitar más energía"],["Check that you are eating enough, and talk it over with a health professional.","Revisa que estés comiendo suficiente y platícalo con un profesional de salud."]],
 balanced:[["In balance","En buen equilibrio"],["Keep what already works for you.","Sostén lo que ya te está funcionando."]],
 above:[["A good moment to move a little more","Buen momento para moverte un poco más"],["Start with one thing: a 10-minute walk today.","Empieza con una cosa: una caminata de 10 minutos hoy."]],
 high:[["Your health would welcome a first step","Tu salud agradecería un primer paso"],["Walk 10 minutes today, and consider booking a check-up.","Camina 10 minutos hoy y considera agendar un chequeo."]],
 higher:[["Worth doing with support","Vale la pena hacerlo acompañado"],["A doctor or dietitian can build a plan with you, at your pace.","Un médico o nutriólogo puede armar contigo un plan, a tu ritmo."]]
};

function BodyMass({state,date,onSetup}){
 const {s,i,f,number,shortDay}=useFitness(state),bmi=bodyMassIndex(state,date);
 return <section className="mt-5"><h3 className="font-serif text-xl">{s("Body mass index","Índice de masa corporal")}</h3>
  {!f.height_cm?<p className="text-sm text-muted-foreground">{s("Add your height to see it.","Agrega tu estatura para verlo.")} <button type="button" className="underline" onClick={onSetup}>{s("Add height","Agregar estatura")}</button></p>
  :!bmi?<p className="text-sm text-muted-foreground">{s("Log a weigh-in to see it.","Registra un pesaje para verlo.")}</p>
  :<><strong className="activity-big">{number(bmi.value)}</strong><p className="font-medium">{BMI[bmi.band][0][i]}</p><p className="text-sm">{BMI[bmi.band][1][i]}</p>
   <p className="text-xs text-muted-foreground mt-2">{s("With your weigh-in from","Con tu pesaje del")} {shortDay(bmi.date)}. {s("The WHO reference range for adults is 18.5 to 24.9. It compares weight with height, does not tell muscle from fat and is not a diagnosis. It does not apply under 20 or during pregnancy.","El rango de referencia de la OMS para adultos es de 18.5 a 24.9. Compara peso con estatura, no distingue músculo de grasa y no es un diagnóstico. No aplica a menores de 20 ni en embarazo.")} <a className="underline" href="https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight" target="_blank" rel="noreferrer">{s("WHO","OMS")}</a></p></>}
 </section>;
}

function BodyForm({state,date,onChange}){
 const {s,i,f,units,has,shortDay}=useFitness(state),[message,setMessage]=useState("");
 const keys=[...(has("weight")?["weight"]:[]),...(has("measures")?MEASURES:[])];
 const body=f.body_metrics.find(x=>x.date===date)||{};
 const initial={...Object.fromEntries(keys.map(k=>[k,body[k]===undefined?"":String(fromStored(k,body[k],units))])),notes:body.notes||""};
 function save(e){
  e.preventDefault();
  const patch=Object.fromEntries([...new FormData(e.currentTarget)].filter(([k,v])=>v!==initial[k]).map(([k,v])=>[k,k==="notes"?v:toStored(k,v,units)]));
  try{onChange(saveBody(state,date,patch));setMessage(s("Saved.","Guardado."))}catch{setMessage(failed(s))}
 }
 if(!keys.length)return null;
 return <form className="grid gap-3 mt-4" onSubmit={save}><p className="text-sm font-medium">{s("New body entry","Nuevo registro corporal")} · {shortDay(date)}</p>
  <div className="fitness-fields">{keys.map(k=><label key={k} className="grid gap-1 text-sm">{NAMES[k][i]+" ("+unitOf(k,units)+")"}<Input name={k} type="number" inputMode="decimal" step="any" min="0" defaultValue={initial[k]}/></label>)}</div>
  <details><summary className="text-sm cursor-pointer">{s("Note","Nota")}</summary><Textarea className="mt-2" name="notes" rows={2} maxLength={NOTES_MAX} aria-label={s("Note about your body","Nota sobre tu cuerpo")} defaultValue={initial.notes}/></details>
  <div className="flex items-center gap-2"><Button type="submit">{s("Save entry","Guardar registro")}</Button><span role="status" className="text-sm text-muted-foreground">{message}</span></div>
 </form>;
}

export function FitnessProgress({state,date,onChange,onSetup}){
 const {s,i,f,units,has,number,shortDay,locale}=useFitness(state);
 if(!f.consent)return <Card className="p-5"><p className="text-sm text-muted-foreground">{s("Set up FitnessOS to see your week against your own targets.","Configura FitnessOS para ver tu semana frente a tus propias metas.")}</p><Button className="mt-3" variant="outline" onClick={onSetup}>{s("Set up","Configurar")}</Button></Card>;
 const rows=weekInputs(state,date),days=loggedDays(state,date),count=days.filter(Boolean).length,trend=weightTrend(state,date),measures=has("measures")?measureChanges(state,date):[];
 // Losing weight is not praised when it is already under the reference range.
 const direction=f.goal==="lose_fat"&&bodyMassIndex(state,date)?.band==="low"?null:weightDirection(f.goal,trend.change);
 const change=x=>(x>0?"+":"")+number(x);
 const summary=r=>{
  if(!r.logged)return s("No data","Sin datos");
  if(r.key==="training")return r.total+(r.target?" / "+r.target:"")+" "+s("sessions","sesiones");
  return s("avg ","prom. ")+number(Math.round(r.average*10)/10)+" "+unitOf(r.key,units)+(r.target?" / "+number(r.target):"")+" · "+r.logged+"/7";
 };
 return <Card className="p-5"><h2 className="editorial-title text-2xl">{s("Your week","Tu semana")}</h2>
  {f.goal&&<p className="text-sm text-muted-foreground">{s("Your goal","Tu objetivo")}: {GOAL_NAMES[f.goal][i]}</p>}
  <p className="mt-2 text-sm">{s(`You logged ${count} of 7 days this week.`,`Registraste ${count} de 7 días esta semana.`)}</p>
  <div className="fitness-week" role="img" aria-label={count+"/7"}>{weekDays(date).map((d,j)=><span key={d}><i data-on={days[j]}/>{new Date(d+"T12:00:00").toLocaleDateString(locale,{weekday:"narrow"})}</span>)}</div>
  {rows.map(r=><div key={r.key} className="fitness-row"><span>{NAMES[r.key][i]}</span><strong>{summary(r)}</strong>{r.target&&r.logged?<Progress value={(r.key==="training"?r.total:r.average)/r.target*100} aria-label={NAMES[r.key][i]}/>:null}</div>)}
  {has("weight")&&<section className="mt-5"><h3 className="font-serif text-xl">{s("Weight","Peso")}</h3>{trend.current.average===null?<p className="text-sm text-muted-foreground">{s("No weigh-ins this week.","Sin pesajes esta semana.")}</p>:<><strong className="activity-big">{number(fromStored("weight",trend.current.average,units))} {unitOf("weight",units)}</strong><p className="text-sm text-muted-foreground">{s("Weekly average","Promedio semanal")} · {trend.current.count} {s(trend.current.count===1?"weigh-in":"weigh-ins",trend.current.count===1?"pesaje":"pesajes")}</p><p className="text-sm">{trend.change===null?s(`To compare weeks, log ${MIN_WEIGH_INS} weigh-ins in each.`,`Para comparar semanas, registra ${MIN_WEIGH_INS} pesajes en cada una.`):change(fromStored("weight",trend.change,units))+" "+unitOf("weight",units)+" "+s("vs. the week before.","vs. la semana anterior.")+(direction?" "+DIRECTION[direction][i]:"")}</p></>}<Trend weeks={trend.weeks} units={units} label={s("Weekly average weight, last 8 weeks","Peso promedio semanal, últimas 8 semanas")}/></section>}
  {measures.length>0&&<section className="mt-5"><h3 className="font-serif text-xl">{s("Measures","Medidas")}</h3>{measures.map(m=><div key={m.key} className="activity-list-row"><span>{NAMES[m.key][i]}</span><span className="text-right"><strong>{number(fromStored(m.key,m.latest.value,units))} {unitOf(m.key,units)}</strong><small className="block text-muted-foreground">{shortDay(m.latest.date)}{m.previous&&" · "+change(Math.round((fromStored(m.key,m.latest.value,units)-fromStored(m.key,m.previous.value,units))*10)/10)+" "+s("since","desde")+" "+shortDay(m.previous.date)}</small></span></div>)}</section>}
  {has("weight")&&<BodyMass state={state} date={date} onSetup={onSetup}/>}
  <BodyForm key={date} state={state} date={date} onChange={onChange}/>
 </Card>;
}

const DEFAULT_TRACKING=["calories","protein_g","training","steps","sleep_hours","weight"];
// Goal, targets and what to show. Changing any of them never touches what was already logged.
export function FitnessGoals({state,onChange}){
 const {s,i,f,units}=useFitness(state),[message,setMessage]=useState("");
 const shownHeight=f.height_cm?String(Math.round(f.height_cm/(units==="imperial"?2.54:1)*10)/10):"";
 function save(e){
  e.preventDefault();const form=new FormData(e.currentTarget),tracking=form.getAll("tracking");
  if(!tracking.length||!f.consent&&!form.get("consent")){setMessage(s("Choose at least one thing and accept to continue.","Elige al menos una cosa y acepta para continuar."));return}
  try{onChange(setupFitness(state,{tracking,units:form.get("units"),goal:form.get("goal"),height_cm:form.get("height")===shownHeight?undefined:form.get("height")===""?"":Number(form.get("height"))*(units==="imperial"?2.54:1),targets:Object.fromEntries(Object.keys(TARGETS).map(k=>[k,form.get("target-"+k)??""]))}));setMessage(s("Saved.","Guardado."))}catch{setMessage(failed(s))}
 }
 return <Card className="p-5"><h2 className="editorial-title text-2xl">{s("Goals","Objetivos")}</h2><p className="text-sm text-muted-foreground">{s("Change them whenever you like. Your history stays.","Cámbialos cuando quieras. Tu historial se queda.")}</p>
  <form key={JSON.stringify([f.goal,f.targets,f.tracking,f.units,f.height_cm])} className="grid gap-4 mt-4" onSubmit={save}>
   <label className="grid gap-1.5 text-sm">{s("Your main goal","Tu objetivo principal")}<Select name="goal" defaultValue={f.goal||""}><option value="">{s("Prefer not to choose","Prefiero no elegir")}</option>{GOALS.map(k=><option key={k} value={k}>{GOAL_NAMES[k][i]}</option>)}</Select></label>
   <label className="grid gap-1.5 text-sm">{s("Height (optional, for body mass index)","Estatura (opcional, para el índice de masa corporal)")+" ("+(units==="imperial"?"in":"cm")+")"}<Input name="height" type="number" inputMode="decimal" step="any" min={units==="imperial"?39.4:HEIGHT[0]} max={units==="imperial"?98.4:HEIGHT[1]} defaultValue={shownHeight}/></label>
   <fieldset className="grid gap-2"><legend className="text-sm font-medium mb-2">{s("Your targets (all optional)","Tus metas (todas opcionales)")}</legend><div className="fitness-fields">{Object.entries(TARGETS).map(([k,[min,max]])=><label key={k} className="grid gap-1 text-sm">{NAMES[k][i]}<small className="text-muted-foreground">{k==="training_sessions_per_week"?s("sessions per week","sesiones por semana"):k==="steps"?s("per day","al día"):unitOf(k,units)+" "+s("per day","al día")}</small><Input name={"target-"+k} type="number" inputMode="decimal" step="any" min={min} max={max} defaultValue={f.targets[k]??""}/></label>)}</div><p className="text-xs text-muted-foreground">{s("Melior never calculates a target for you.","Melior nunca calcula una meta por ti.")}</p></fieldset>
   <details open={!f.consent}><summary className="text-sm cursor-pointer">{s("What do you want to track?","¿Qué quieres medir?")}</summary><div className="grid gap-2 mt-3">{TRACKABLE.map(k=><label key={k} className="flex! flex-row! items-center gap-2"><Checkbox name="tracking" value={k} defaultChecked={f.consent?f.tracking.includes(k):DEFAULT_TRACKING.includes(k)}/>{NAMES[k][i]}</label>)}<label className="grid gap-1.5 text-sm mt-2">{s("Units","Unidades")}<Select name="units" defaultValue={units}><option value="metric">kg · cm</option><option value="imperial">lb · in</option></Select></label></div></details>
   {!f.consent&&<label className="flex! flex-row! items-start gap-2 text-sm"><Checkbox name="consent"/><span>{s("I agree to save this. Food, sleep, weight and measures may reveal health information. It is saved encrypted in your vault, goes into your backups and you can delete it.","Acepto que se guarde. Comida, sueño, peso y medidas pueden revelar información de salud. Se guarda cifrado en tu bóveda, entra en tus respaldos y puedes borrarlo.")} <a className="underline" href="/privacy" target="_blank" rel="noreferrer">{s("Privacy notice","Aviso de privacidad")}</a></span></label>}
   <div className="flex items-center gap-2"><Button type="submit">{s("Save goals","Guardar objetivos")}</Button><span role="status" className="text-sm">{message}</span></div>
  </form>
  {f.consent&&<Button type="button" variant="ghost" className="mt-4" onClick={()=>{if(confirm(s("Delete everything FitnessOS saved? Workouts and steps stay.","¿Borrar todo lo que guardó FitnessOS? Tus entrenos y pasos se conservan."))){onChange(clearFitness(state));setMessage("")}}}>{s("Delete FitnessOS data","Borrar datos de FitnessOS")}</Button>}
 </Card>;
}
