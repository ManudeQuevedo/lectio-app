// FitnessOS: what the person logs (food, sleep, weight, measures) next to the movement already kept in
// `activity`. Optional `state.fitness`, inside the encrypted workspace. A missing field means "no data",
// never zero, and no target is ever computed for anyone. Mirrors Core/Fitness.swift in melior-ios.
import {localDay} from "./growth.js";
import {activityOf,weekDays} from "./activity.js";

export const TRACKABLE=["kcal","protein","training","steps","sleepH","weight","measures"];
export const INPUTS=["kcal","protein","training","steps","sleepH"];
// [min, max] in the stored units: kcal, grams, hours, kilograms, centimetres.
export const DAY_FIELDS={kcal:[0,20000],protein:[0,1000],sleepH:[0,24]};
export const BODY_FIELDS={weightKg:[20,400],waistCm:[20,300],hipCm:[20,300],chestCm:[20,300],armCm:[10,150],thighCm:[10,200]};
export const MEASURES=["waistCm","hipCm","chestCm","armCm","thighCm"];
export const GOALS={kcal:[1,20000],protein:[1,1000],steps:[1,200000],sleepH:[1,24],training:[1,7]};
export const UNITS=["metric","imperial"];
// A weekly weight comparison needs a few weigh-ins on each side; one reading is mostly noise.
export const MIN_WEIGH_INS=3;
export const TREND_WEEKS=8;
const KG_PER_LB=0.45359237,CM_PER_IN=2.54;

const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T12:00:00Z"))&&new Date(x+"T12:00:00Z").toISOString().slice(0,10)===x;
const within=(x,[min,max])=>Number.isFinite(x)&&x>=min&&x<=max;
const object=x=>Boolean(x&&typeof x==="object"&&!Array.isArray(x));
const records=(list,fields)=>Array.isArray(list)&&list.every(x=>object(x)&&day(x.date)&&Object.entries(fields).every(([k,range])=>x[k]===undefined||within(x[k],range)))&&new Set(list.map(x=>x.date)).size===list.length;
const empty=()=>({consent:"",tracking:[],units:"metric",goals:{},days:[],body:[]});
export const fitnessOf=s=>({...empty(),...(s.fitness||{})});

export function validFitness(v){
 if(v===undefined)return true;
 if(!object(v))return false;
 const f={...empty(),...v};
 return (f.consent===""||day(f.consent))&&Array.isArray(f.tracking)&&f.tracking.every(k=>typeof k==="string")&&new Set(f.tracking).size===f.tracking.length&&UNITS.includes(f.units)&&object(f.goals)&&Object.entries(GOALS).every(([k,range])=>f.goals[k]===undefined||within(f.goals[k],range))&&records(f.days,DAY_FIELDS)&&records(f.body,BODY_FIELDS);
}
const write=(s,patch)=>{const fitness={...fitnessOf(s),...patch};if(!validFitness(fitness))throw Error("Invalid fitness entry");return {...s,fitness}};

// Choosing what to track is also the consent to keep it. Unticking something hides it, it deletes nothing.
export function setupFitness(s,{tracking,units="metric",goals={}},date=localDay()){
 const clean={};
 for(const k of Object.keys(GOALS))if(goals[k]!==undefined&&goals[k]!=="")clean[k]=Number(goals[k]);
 return write(s,{consent:fitnessOf(s).consent||date,tracking:TRACKABLE.filter(k=>tracking.includes(k)),units,goals:clean});
}
// Only the keys present in `patch` change; "" removes a value.
function upsert(s,key,fields,date,patch){
 const f=fitnessOf(s);
 if(!f.consent)throw Error("Consent required");
 const item={...f[key].find(x=>x.date===date),date};
 for(const k of Object.keys(fields)){
  if(!(k in patch))continue;
  if(patch[k]===""||patch[k]===null||patch[k]===undefined)delete item[k];
  else item[k]=Math.round(Number(patch[k])*100)/100;
 }
 const rest=f[key].filter(x=>x.date!==date);
 return write(s,{[key]:Object.keys(item).length>1?[...rest,item]:rest});
}
export const saveFitnessDay=(s,date,patch)=>upsert(s,"days",DAY_FIELDS,date,patch);
export const saveBody=(s,date,patch)=>upsert(s,"body",BODY_FIELDS,date,patch);
// Withdrawing consent deletes what FitnessOS stored. Workouts and steps belong to Movement and stay.
export const clearFitness=s=>({...s,fitness:empty()});

const isWeight=k=>k==="weightKg";
export const fromStored=(k,x,units)=>units==="imperial"&&(isWeight(k)||MEASURES.includes(k))?Math.round(x/(isWeight(k)?KG_PER_LB:CM_PER_IN)*10)/10:x;
export const toStored=(k,x,units)=>x===""?"":units==="imperial"&&(isWeight(k)||MEASURES.includes(k))?Number(x)*(isWeight(k)?KG_PER_LB:CM_PER_IN):Number(x);
export const unitOf=(k,units)=>isWeight(k)?(units==="imperial"?"lb":"kg"):MEASURES.includes(k)?(units==="imperial"?"in":"cm"):({kcal:"kcal",protein:"g",sleepH:"h"})[k]||"";

const mean=xs=>xs.length?Math.round(xs.reduce((a,b)=>a+b,0)/xs.length*100)/100:null;
// One row per tracked input: seven values (null = nothing logged) and the average of the logged days only.
export function weekInputs(s,date=localDay()){
 const f=fitnessOf(s),a=activityOf(s),days=weekDays(date);
 const value={
  training:d=>{const w=a.workouts.filter(x=>x.date===d);return w.length?w.reduce((n,x)=>n+x.minutes,0):null},
  steps:d=>a.steps.find(x=>x.date===d)?.count??null
 };
 return INPUTS.filter(k=>f.tracking.includes(k)).map(key=>{
  const values=days.map(value[key]||(d=>f.days.find(x=>x.date===d)?.[key]??null)),logged=values.filter(x=>x!==null);
  return {key,values,logged:logged.length,average:mean(logged),goal:f.goals[key]??null};
 });
}
const shift=(date,n)=>{const d=new Date(date+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
// Weekly average weight, oldest first, and the change from the week before when both weeks have enough readings.
export function weightTrend(s,date=localDay()){
 const f=fitnessOf(s),monday=weekDays(date)[0];
 const weeks=Array.from({length:TREND_WEEKS},(_,i)=>{
  const start=shift(monday,(i-TREND_WEEKS+1)*7),end=shift(start,6);
  const xs=f.body.filter(x=>x.date>=start&&x.date<=end&&x.weightKg!==undefined).map(x=>x.weightKg);
  return {start,average:mean(xs),count:xs.length};
 });
 const [previous,current]=weeks.slice(-2);
 const change=previous.count>=MIN_WEIGH_INS&&current.count>=MIN_WEIGH_INS?Math.round((current.average-previous.average)*100)/100:null;
 return {weeks,current,previous,change};
}
// Latest and previous reading of each measure up to the end of the selected week.
export function measureChanges(s,date=localDay()){
 const end=weekDays(date)[6],body=fitnessOf(s).body.filter(x=>x.date<=end).sort((a,b)=>b.date.localeCompare(a.date));
 return MEASURES.map(key=>{const [latest,previous]=body.filter(x=>x[key]!==undefined);return latest?{key,latest:{date:latest.date,value:latest[key]},previous:previous?{date:previous.date,value:previous[key]}:null}:null}).filter(Boolean);
}
