// FitnessOS: daily logs and body metrics in the optional `life.fitness` key, inside the encrypted
// workspace. A missing field means "no data", never zero, and no target is ever computed for anyone.
// Movement already records workouts and steps, so those are read from `activity` first.
// Mirrors Core/Fitness.swift in melior-ios.
import {localDay} from "./growth.js";
import {activityOf,recordSteps,weekDays} from "./activity.js";
import {lifeOf,saveHabit,markHabit,activeHabits,habitLog,didHabit,weekStart} from "./life.js";

export const GOALS=["lose_fat","build_muscle","maintain"];
export const TRACKABLE=["calories","protein_g","training","steps","sleep_hours","weight","measures"];
export const INPUTS=["calories","protein_g","training","steps","sleep_hours"];
export const TARGETS={calories:[1,20000],protein_g:[1,1000],training_sessions_per_week:[1,14],steps:[1,200000],sleep_hours:[1,24]};
// [min, max] in the stored units: kcal, grams, steps, hours, kilograms, centimetres.
export const DAY_FIELDS={calories:[0,20000],protein_g:[0,1000],steps:[0,200000],sleep_hours:[0,24]};
export const BODY_FIELDS={weight:[20,400],waist:[20,300],hip:[20,300],chest:[20,300],arm:[10,150],thigh:[10,200]};
export const MEASURES=["waist","hip","chest","arm","thigh"];
export const UNITS=["metric","imperial"];
export const NOTES_MAX=1000;
export const HEIGHT=[100,250];
// A weekly weight comparison needs a few weigh-ins on each side; one reading is mostly noise.
export const MIN_WEIGH_INS=3;
export const TREND_WEEKS=8;
const KG_PER_LB=0.45359237,CM_PER_IN=2.54;

const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T12:00:00Z"))&&new Date(x+"T12:00:00Z").toISOString().slice(0,10)===x;
const within=(x,[min,max])=>Number.isFinite(x)&&x>=min&&x<=max;
const object=x=>Boolean(x&&typeof x==="object"&&!Array.isArray(x));
const numbers=(x,fields)=>Object.entries(fields).every(([k,range])=>x[k]===undefined||within(x[k],range));
const note=x=>x===undefined||typeof x==="string"&&x.length<=NOTES_MAX;
const validLog=x=>object(x)&&numbers(x,DAY_FIELDS)&&(x.steps===undefined||Number.isInteger(x.steps))&&(x.trained===undefined||typeof x.trained==="boolean")&&note(x.notes);
const empty=()=>({consent:"",tracking:[],units:"metric",targets:{},daily_logs:{},body_metrics:[]});
export const fitnessOf=s=>({...empty(),...(s.life?.fitness||{})});

export function validFitness(v){
 if(v===undefined)return true;
 if(!object(v))return false;
 const f={...empty(),...v};
 return (f.consent===""||day(f.consent))&&(f.goal===undefined||GOALS.includes(f.goal))
  &&Array.isArray(f.tracking)&&f.tracking.every(k=>typeof k==="string")&&new Set(f.tracking).size===f.tracking.length&&UNITS.includes(f.units)
  &&object(f.targets)&&numbers(f.targets,TARGETS)&&(f.height_cm===undefined||within(f.height_cm,HEIGHT))
  &&(f.commitment===undefined||typeof f.commitment==="string"&&f.commitment.length<=200)
  &&(f.reviews===undefined||Array.isArray(f.reviews)&&f.reviews.every(x=>object(x)&&day(x.week)&&note(x.blocker)&&note(x.adjustment))&&new Set(f.reviews.map(x=>x.week)).size===f.reviews.length)
  &&object(f.daily_logs)&&Object.entries(f.daily_logs).every(([date,log])=>day(date)&&validLog(log))
  &&Array.isArray(f.body_metrics)&&f.body_metrics.every(x=>object(x)&&day(x.date)&&numbers(x,BODY_FIELDS)&&note(x.notes))&&new Set(f.body_metrics.map(x=>x.date)).size===f.body_metrics.length;
}
const write=(s,patch)=>{
 const fitness={...fitnessOf(s),...patch};
 if(fitness.goal===undefined)delete fitness.goal;
 if(fitness.height_cm===undefined)delete fitness.height_cm;
 if(fitness.commitment===undefined)delete fitness.commitment;
 if(!validFitness(fitness))throw Error("Invalid fitness entry");
 return {...s,life:{...lifeOf(s),fitness}};
};

// Choosing what to track is also the consent to keep it. Unticking something hides it, it deletes nothing.
export function setupFitness(s,{tracking,units="metric",goal="",targets={},height_cm},date=localDay()){
 const clean={};
 for(const k of Object.keys(TARGETS))if(targets[k]!==undefined&&targets[k]!=="")clean[k]=Number(targets[k]);
 // Left out keeps the height; blank removes it.
 const height=height_cm===undefined?fitnessOf(s).height_cm:height_cm===""?undefined:rounded(height_cm);
 return write(s,{height_cm:height,consent:fitnessOf(s).consent||date,goal:goal||undefined,tracking:TRACKABLE.filter(k=>tracking.includes(k)),units,targets:clean});
}
const blank=x=>x===""||x===null||x===undefined;
const rounded=x=>Math.round(Number(x)*100)/100;
// Only the keys present in `patch` change; a blank removes the value.
function merge(old,patch,fields){
 const item={...old};
 for(const k of [...Object.keys(fields),"trained","notes"]){
  if(!(k in patch))continue;
  const value=k==="notes"?String(patch[k]??"").trim():patch[k];
  if(blank(value))delete item[k];
  else item[k]=k in fields?rounded(value):value;
 }
 return item;
}
function needConsent(s){const f=fitnessOf(s);if(!f.consent)throw Error("Consent required");return f}
export function saveDailyLog(s,date,patch){
 const f=needConsent(s),item=merge(f.daily_logs[date],patch,DAY_FIELDS),daily_logs={...f.daily_logs};
 if(Object.keys(item).length)daily_logs[date]=item;else delete daily_logs[date];
 const next=write(s,{daily_logs});
 // Movement shows the same steps.
 const moved=blank(patch.steps)?next:recordSteps(next,date,item.steps);
 return patch.trained===true?syncCommitment(moved,date):moved;
}
export function saveBody(s,date,patch){
 const f=needConsent(s),item=merge({...f.body_metrics.find(x=>x.date===date),date},patch,BODY_FIELDS);
 const rest=f.body_metrics.filter(x=>x.date!==date);
 return write(s,{body_metrics:Object.keys(item).length>1?[...rest,item]:rest});
}
// Withdrawing consent deletes what FitnessOS stored. Workouts and steps belong to Movement and stay.
export const clearFitness=s=>({...s,life:{...lifeOf(s),fitness:empty()}});

const isWeight=k=>k==="weight";
const imperial=(k,units)=>units==="imperial"&&(isWeight(k)||MEASURES.includes(k));
export const fromStored=(k,x,units)=>imperial(k,units)?Math.round(x/(isWeight(k)?KG_PER_LB:CM_PER_IN)*10)/10:x;
export const toStored=(k,x,units)=>x===""?"":imperial(k,units)?Number(x)*(isWeight(k)?KG_PER_LB:CM_PER_IN):Number(x);
export const unitOf=(k,units)=>isWeight(k)?(units==="imperial"?"lb":"kg"):MEASURES.includes(k)?(units==="imperial"?"in":"cm"):({calories:"kcal",protein_g:"g",sleep_hours:"h"})[k]||"";

// What Movement recorded wins over the daily log; the log covers days Movement knows nothing about.
export const stepsOn=(s,date)=>activityOf(s).steps.find(x=>x.date===date)?.count??fitnessOf(s).daily_logs[date]?.steps??null;
export function sessionsOn(s,date){
 const workouts=activityOf(s).workouts.filter(x=>x.date===date).length,trained=fitnessOf(s).daily_logs[date]?.trained;
 return workouts||(trained===undefined?null:Number(trained));
}
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const mean=xs=>xs.length?Math.round(sum(xs)/xs.length*100)/100:null;
// One row per tracked input: seven values (null = nothing logged) and the average of the logged days only.
// Training also reports the sessions of the week, to compare with its weekly target.
export function weekInputs(s,date=localDay()){
 const f=fitnessOf(s),days=weekDays(date);
 const value={training:d=>sessionsOn(s,d),steps:d=>stepsOn(s,d)};
 return INPUTS.filter(k=>f.tracking.includes(k)).map(key=>{
  const values=days.map(value[key]||(d=>f.daily_logs[d]?.[key]??null)),logged=values.filter(x=>x!==null);
  return {key,values,logged:logged.length,total:sum(logged),average:mean(logged),target:f.targets[key==="training"?"training_sessions_per_week":key]??null};
 });
}
const shift=(date,n)=>{const d=new Date(date+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
// Weekly average weight, oldest first, and the change from the week before when both weeks have enough readings.
export function weightTrend(s,date=localDay()){
 const f=fitnessOf(s),monday=weekDays(date)[0];
 const weeks=Array.from({length:TREND_WEEKS},(_,i)=>{
  const start=shift(monday,(i-TREND_WEEKS+1)*7),end=shift(start,6);
  const xs=f.body_metrics.filter(x=>x.date>=start&&x.date<=end&&x.weight!==undefined).map(x=>x.weight);
  return {start,average:mean(xs),count:xs.length};
 });
 const [previous,current]=weeks.slice(-2);
 const change=previous.count>=MIN_WEIGH_INS&&current.count>=MIN_WEIGH_INS?Math.round((current.average-previous.average)*100)/100:null;
 return {weeks,current,previous,change};
}
// Latest and previous reading of each measure up to the end of the selected week.
export function measureChanges(s,date=localDay()){
 const end=weekDays(date)[6],body=fitnessOf(s).body_metrics.filter(x=>x.date<=end).sort((a,b)=>b.date.localeCompare(a.date));
 return MEASURES.map(key=>{const [latest,previous]=body.filter(x=>x[key]!==undefined);return latest?{key,latest:{date:latest.date,value:latest[key]},previous:previous?{date:previous.date,value:previous[key]}:null}:null}).filter(Boolean);
}

// Which days of the week hold anything at all. A day without data is simply a day without data.
export function loggedDays(s,date=localDay()){
 const f=fitnessOf(s);
 return weekDays(date).map(d=>Boolean(f.daily_logs[d])||f.body_metrics.some(x=>x.date===d)||sessionsOn(s,d)!==null||stepsOn(s,d)!==null);
}
// Reads a weekly weight change against the chosen goal. It names a direction and never grades it.
export function weightDirection(goal,change){
 if(!goal||change===null)return null;
 if(goal==="maintain")return Math.abs(change)<=0.5?"toward":"away";
 if(Math.abs(change)<0.1)return "steady";
 return (goal==="lose_fat"?change<0:change>0)?"toward":"away";
}

// Body mass index from the latest weigh-in up to the end of the selected week: kg / m².
// The bands are the WHO adult ones; screens name them as states to act on, never as labels for a person.
export function bodyMassIndex(s,date=localDay()){
 const f=fitnessOf(s),end=weekDays(date)[6];
 const last=f.body_metrics.filter(x=>x.date<=end&&x.weight!==undefined).sort((a,b)=>b.date.localeCompare(a.date))[0];
 if(!f.height_cm||!last)return null;
 const value=Math.round(last.weight/(f.height_cm/100)**2*10)/10;
 return {value,date:last.date,band:value<18.5?"low":value<25?"balanced":value<30?"above":value<35?"high":"higher"};
}

// The commitment is one of the person's own habits (cue, minimum, way back), linked by id.
export const commitmentOf=s=>activeHabits(s).find(h=>h.id===fitnessOf(s).commitment)||null;
export function saveFitnessCommitment(s,{habitId,title,cue,minimum},date=localDay()){
 needConsent(s);
 if(habitId){
  if(!activeHabits(s).some(h=>h.id===habitId))throw Error("Invalid fitness entry");
  return write(s,{commitment:habitId});
 }
 const next=saveHabit(s,{title,cue,minimum,target:title},date);
 return write(next,{commitment:lifeOf(next).habits.at(-1).id});
}
// Stops following it here. The habit stays where habits live.
export const stopFitnessCommitment=s=>write(s,{commitment:undefined});
const habitOpen=(h,date)=>h.periods.some(p=>p.start<=date&&(p.end===null||date<=p.end));
// Logged training counts as keeping the commitment; it never removes or downgrades a mark.
export function syncCommitment(s,date){
 const h=commitmentOf(s);
 if(!h||!habitOpen(h,date)||!(sessionsOn(s,date)>0)||didHabit(habitLog(s,h.id,date)))return s;
 return markHabit(s,h.id,"target",{},date);
}
export function keptDays(s,date=localDay()){
 const h=commitmentOf(s);
 return h?weekDays(date).filter(d=>didHabit(habitLog(s,h.id,d))).length:0;
}
export const reviewOf=(s,date=localDay())=>(fitnessOf(s).reviews||[]).find(x=>x.week===weekStart(date))||null;
// The latest adjustment chosen before this week, to keep it in sight.
export const lastAdjustment=(s,date=localDay())=>(fitnessOf(s).reviews||[]).filter(x=>x.week<weekStart(date)&&x.adjustment).sort((a,b)=>b.week.localeCompare(a.week))[0]?.adjustment||"";
export function saveFitnessReview(s,{blocker="",adjustment=""},date=localDay()){
 const f=needConsent(s),week=weekStart(date),item={week};
 if(blocker.trim())item.blocker=blocker.trim();
 if(adjustment.trim())item.adjustment=adjustment.trim();
 const rest=(f.reviews||[]).filter(x=>x.week!==week);
 return write(s,{reviews:Object.keys(item).length>1?[...rest,item]:rest});
}
