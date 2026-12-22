// Account-scoped, optional presentation preferences and ritual records.
import {activeHabits,habitLog,didHabit,markHabit} from "./life.js";
export const DASHBOARD_MODULES=["support","rituals","practice","agenda","knowledge","values","progress","wellbeing","areas","reflection"];
export const DAY_MODES=["flow","simplify","recover","rebalance"];
export const DEFAULT_LAYOUT={order:DASHBOARD_MODULES,hidden:[],showXP:false,density:"comfortable"};
const unique=a=>new Set(a).size===a.length;
const str=(v,max)=>typeof v==="string"&&v.length<=max;
const dayValid=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
export function validDashboardLayout(v){
 if(v===undefined)return true;
 return !!v&&Array.isArray(v.order)&&unique(v.order)&&v.order.length===DASHBOARD_MODULES.length&&v.order.every(k=>DASHBOARD_MODULES.includes(k))&&Array.isArray(v.hidden)&&unique(v.hidden)&&v.hidden.every(k=>DASHBOARD_MODULES.includes(k))&&typeof v.showXP==="boolean"&&["comfortable","compact"].includes(v.density);
}
export const dashboardLayout=s=>validDashboardLayout(s.dashboardLayout)&&s.dashboardLayout?s.dashboardLayout:DEFAULT_LAYOUT;
export function saveDashboardLayout(s,v){if(!validDashboardLayout(v)||!v)throw Error("invalid layout");return {...s,dashboardLayout:v}}
export function dashboardGroups(layout,mode){
 const keep=mode==="recover"?["support","reflection","wellbeing","values"]:mode==="simplify"?["rituals","practice","agenda"]:mode==="rebalance"?["agenda","areas"]:["support","practice","knowledge"];
 // Flow keeps the first screen to the starting plan (while there is one), the daily practice and learning; rituals, agenda, values and
 // progress stay one tap away under "Other parts of my day". Nothing is hidden or deleted.
 const visible=layout.order.filter(k=>!layout.hidden.includes(k));
 return {primary:visible.filter(k=>keep.includes(k)),secondary:visible.filter(k=>!keep.includes(k))};
}
export const RITUAL_TEMPLATES=[
 {id:"light",title:["First Light","Primeros rayos"],steps:[["Set one intention","Define una intención"],["Read a page","Lee una página"],["Make time for movement","Haz espacio para moverte"]]},
 {id:"pause",title:["Mindful Pause","Pausa consciente"],steps:[["Pause for a moment","Haz una pausa"],["Notice what you need","Reconoce lo que necesitas"]]},
 {id:"evening",title:["Afterglow","Luz de ocaso"],steps:[["Notice something meaningful","Reconoce algo significativo"],["Prepare for tomorrow","Prepárate para mañana"],["Make room for rest","Haz espacio para descansar"]]}
];
export const ritualsOf=s=>s.rituals??{items:[],records:[]};
export function validRituals(s){
 const v=ritualsOf(s);if(!v||!Array.isArray(v.items)||v.items.length>40||!Array.isArray(v.records)||v.records.length>10000)return false;
 return unique(v.items.map(r=>r?.id))&&v.items.every(r=>r&&str(r.id,100)&&r.id&&str(r.name,80)&&r.name.trim()&&str(r.areaId,100)&&["active","paused","archived"].includes(r.status)&&str(r.time,5)&&(!r.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time))&&Array.isArray(r.days)&&r.days.length&&unique(r.days)&&r.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6)&&Array.isArray(r.steps)&&r.steps.length>=1&&r.steps.length<=10&&unique(r.steps.map(x=>x?.id))&&unique(r.steps.filter(x=>x?.habitId).map(x=>x.habitId))&&r.steps.every(x=>x&&str(x.id,100)&&x.id&&str(x.title,140)&&x.title.trim()&&str(x.habitId,100)&&typeof x.essential==="boolean")&&r.steps.some(x=>x.essential))&&unique(v.records.map(r=>r?.ritualId+"|"+r?.day))&&v.records.every(r=>r&&v.items.some(x=>x.id===r.ritualId)&&dayValid(r.day)&&["essential","habitual"].includes(r.version)&&Array.isArray(r.checked)&&r.checked.length<=10&&unique(r.checked)&&r.checked.every(x=>str(x,100)));
}
export function saveRitual(s,values){
 const v=ritualsOf(s),old=v.items.find(r=>r.id===values.id),activeIds=new Set(activeHabits(s).map(h=>h.id));
 if(values.steps.some(x=>x.habitId&&!activeIds.has(x.habitId)&&!old?.steps.some(y=>y.habitId===x.habitId)))throw Error("inactive habit");
 const r={id:old?.id||crypto.randomUUID(),name:values.name.trim(),areaId:values.areaId||"",status:old?.status||"active",time:values.time||"",days:values.days,steps:values.steps.map(x=>({id:x.id||crypto.randomUUID(),title:x.title.trim(),habitId:x.habitId||"",essential:!!x.essential}))};
 const next={...s,rituals:{...v,items:old?v.items.map(x=>x.id===r.id?r:x):[...v.items,r]}};
 if(!validRituals(next))throw Error("invalid ritual");return next;
}
export function ritualStatus(s,id,status){
 const v=ritualsOf(s),next={...s,rituals:{...v,items:v.items.map(r=>r.id===id?{...r,status}:r)}};
 if(!validRituals(next))throw Error("invalid status");return next;
}
export function ritualForDay(s,r,day,version="habitual"){
 const record=ritualsOf(s).records.find(x=>x.ritualId===r.id&&x.day===day);
 return {record,checked:r.steps.filter(x=>x.habitId?(version==="essential"?didHabit(habitLog(s,x.habitId,day)):habitLog(s,x.habitId,day)?.status==="target"):record?.checked.includes(x.id)).map(x=>x.id)};
}
export function recordRitualStep(s,id,stepId,day,version){
 const r=ritualsOf(s).items.find(x=>x.id===id),step=r?.steps.find(x=>x.id===stepId);
 if(!step||r.status!=="active"||!dayValid(day)||!r.days.includes(new Date(day+"T12:00:00").getDay())||!["essential","habitual"].includes(version))throw Error("invalid ritual step");
 let next=s;
 if(step.habitId){
  if(!activeHabits(s).some(h=>h.id===step.habitId))throw Error("inactive habit");
  next=markHabit(s,step.habitId,version==="essential"?"minimum":"target",{},day);
 }
 const v=ritualsOf(next),old=v.records.find(x=>x.ritualId===id&&x.day===day);
 const item={ritualId:id,day,version,checked:[...new Set([...(old?.checked||[]).filter(k=>r.steps.some(y=>y.id===k)),stepId])]};
 next={...next,rituals:{...v,records:[...v.records.filter(x=>x.ritualId!==id||x.day!==day),item]}};
 if(!validRituals(next))throw Error("invalid ritual record");return next;
}
