// Optional private snapshot field; no change to account ownership or database schema.
export const DRINKS=["water","coffee","tea","milk","juice","soda","energy","alcohol","other"];
const empty=()=>({workouts:[],steps:[],drinks:[],wake:[]});
export const activityOf=s=>s.activity||empty();
export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const dateOk=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
const timeOk=x=>typeof x==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const textOk=(x,max)=>typeof x==="string"&&x.trim().length>0&&x.length<=max;
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const unique=(xs,k)=>new Set(xs.map(x=>x[k])).size===xs.length;
export function validActivity(s){
 if(s.activity===undefined)return true;
 const a=s.activity;if(!a||!["workouts","steps","drinks","wake"].every(k=>Array.isArray(a[k])))return false;
 return a.workouts.every(x=>x&&textOk(x.id,100)&&dateOk(x.date)&&int(x.minutes,1,720)&&Array.isArray(x.exercises)&&x.exercises.length>=1&&x.exercises.length<=12&&x.exercises.every(y=>textOk(y,100)))&&unique(a.workouts,"id")
 &&a.steps.every(x=>x&&dateOk(x.date)&&int(x.count,0,200000)&&["manual","estimated","mixed"].includes(x.source))&&unique(a.steps,"date")
 &&a.drinks.every(x=>x&&textOk(x.id,100)&&dateOk(x.date)&&timeOk(x.time)&&DRINKS.includes(x.type)&&int(x.ml,1,5000))&&unique(a.drinks,"id")
 &&a.wake.every(x=>x&&dateOk(x.date)&&timeOk(x.time))&&unique(a.wake,"date");
}
const change=(s,key,items)=>{const result={...s,activity:{...activityOf(s),[key]:items}};if(!validActivity(result))throw Error("Invalid activity entry");return result};
export const dailySteps=(s,date)=>activityOf(s).steps.find(x=>x.date===date)||{date,count:0,source:"manual"};
export function recordSteps(s,date,count,estimated=false){
 const old=dailySteps(s,date),n=estimated?Math.min(200000,old.count+count):count;
 if(estimated&&!int(count,0,200000))throw Error("Invalid step count");
 const a=activityOf(s),source=estimated?(old.count&&old.source!=="estimated"?"mixed":"estimated"):"manual";
 return change(s,"steps",[...a.steps.filter(x=>x.date!==date),{date,count:n,source}]);
}
export function saveWorkout(s,input){
 const item={id:input.id||crypto.randomUUID(),date:input.date,minutes:Number(input.minutes),exercises:input.exercises.map(v=>v.trim()).filter(Boolean)};
 return change(s,"workouts",[...activityOf(s).workouts.filter(x=>x.id!==item.id),item]);
}
export function saveDrink(s,input){
 const item={id:input.id||crypto.randomUUID(),date:input.date,time:input.time,type:input.type,ml:Number(input.ml)};
 return change(s,"drinks",[...activityOf(s).drinks.filter(x=>x.id!==item.id),item]);
}
export function setWake(s,date,time){return change(s,"wake",[...activityOf(s).wake.filter(x=>x.date!==date),{date,time}])}
export function removeActivity(s,key,id){if(!["workouts","drinks"].includes(key))throw Error("Invalid entry");return change(s,key,activityOf(s)[key].filter(x=>x.id!==id))}
export function weekDays(date){
 const d=new Date(date+"T12:00:00");d.setDate(d.getDate()-((d.getDay()+6)%7));
 return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(x.getDate()+i);return dayKey(x)});
}
export function weeklyActivity(s,date){
 const days=weekDays(date),a=activityOf(s),workouts=a.workouts.filter(x=>days.includes(x.date));
 return {days,workouts,minutes:workouts.reduce((v,x)=>v+x.minutes,0),exercises:workouts.reduce((v,x)=>v+x.exercises.length,0),steps:days.map(d=>dailySteps(s,d).count)};
}
export function drinksToday(s,date){const entries=activityOf(s).drinks.filter(x=>x.date===date).sort((a,b)=>a.time.localeCompare(b.time));return {entries,ml:entries.reduce((n,x)=>n+x.ml,0),water:entries.filter(x=>x.type==="water").reduce((n,x)=>n+x.ml,0)}}
export function coffeeDelay(s,date){
 const wake=activityOf(s).wake.find(x=>x.date===date),coffee=drinksToday(s,date).entries.find(x=>x.type==="coffee");
 if(!wake)return null;
 const min=x=>{const [h,m]=x.split(":").map(Number);return h*60+m};
 const start=min(wake.time),fmt=x=>String(Math.floor(x/60)%24).padStart(2,"0")+":"+String(x%60).padStart(2,"0");
 return {start:fmt(start+90),end:fmt(start+120),nextDay:start+90>=1440||start+120>=1440,elapsed:coffee?min(coffee.time)-start:null};
}
// Sensor heuristic, intentionally not a clinical pedometer: use magnitude
// (orientation-independent), high-pass baseline and consecutive cadence.
export function stepDetector(){
 let baseline=null,high=false,last=-Infinity,streak=0;
 return (x,y,z,ms)=>{
  if(![x,y,z,ms].every(Number.isFinite))return 0;
  const magnitude=Math.hypot(x,y,z);
  if(baseline===null){baseline=magnitude;return 0}
  baseline=.92*baseline+.08*magnitude;
  const signal=magnitude-baseline;
  if(signal<.35)high=false;
  if(signal<1.15||high)return 0;high=true;
  const gap=ms-last;if(gap<300)return 0;
  last=ms;streak=gap<=1500?streak+1:1;
  return streak>=3?(streak===3?3:1):0;
 };
}
