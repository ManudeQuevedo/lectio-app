import {addDays,localDay,reviewSchedule} from "./growth.js";
export const VIRTUES=["wisdom","courage","temperance","justice"];
export const IDENTITIES=["reader","stoic","disciplined","thinker","custom"];
import {SENSITIVE} from "./restart.js";
export const CAUSES=["time","energy","distraction","difficulty","external","rest","unknown"];
// What life was doing. Kept in its own optional field, with cause "unknown", so copies of the app
// that only know CAUSES still read these records.
export const FEELINGS=["family","grief","adrift","stress","anger","lonely"];
export const SOURCES=["course","article","podcast","video","experience","conversation","certification","other"];
const arrayKeys=["habits","logs","days","commitments","ideas","sources","weeks","focus","controls","sourceReviews"];
export const emptyLife=()=>Object.fromEntries(arrayKeys.map(k=>[k,[]]));
export const lifeOf=s=>({...emptyLife(),...(s.life||{})});
const clean=x=>typeof x==="string"?x.trim():"";
const validText=(x,max=2000,required=true)=>typeof x==="string"&&x.length<=max&&(!required||Boolean(x.trim()));
const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x+"T12:00:00Z"))&&new Date(x+"T12:00:00Z").toISOString().slice(0,10)===x;
const id=x=>validText(x,200);
const virtue=x=>x===""||VIRTUES.includes(x);
const unique=(a,key="id")=>new Set(a.map(x=>x[key])).size===a.length;
const fail=m=>{throw Error(m)};
const write=(s,k,a)=>({...s,life:{...lifeOf(s),[k]:a}});
export const activeHabits=s=>lifeOf(s).habits.filter(h=>h.status==="active");
export const activeCommitments=s=>lifeOf(s).commitments.filter(c=>c.status==="active");
export const dailyRecord=(s,d=localDay())=>lifeOf(s).days.find(x=>x.date===d)||{date:d,gratitude:[],intention:"",focus:"",focusId:"",evening:"",win:"",virtue:""};
// Habits saved with only a name store it as the identity phrase too; that copy is not worth showing.
export const identityLine=h=>{const text=clean(h?.identityText);return text.toLocaleLowerCase()===clean(h?.title).toLocaleLowerCase()?"":text};
export const habitLog=(s,habitId,date=localDay())=>lifeOf(s).logs.find(l=>l.habitId===habitId&&l.date===date);
export function validLife(s){
 if(s.life===undefined)return true;
 if(!s.life||typeof s.life!=="object"||Array.isArray(s.life))return false;
 const l=lifeOf(s);
 if(!arrayKeys.every(k=>Array.isArray(l[k])&&l[k].every(x=>x&&typeof x==="object")))return false;
 const habits=l.habits,commits=l.commitments;
 if(!habits.every(h=>id(h.id)&&validText(h.title,100)&&IDENTITIES.includes(h.identity)&&validText(h.identityText,160)&&validText(h.cue,200)&&validText(h.minimum,200)&&validText(h.target,200)&&virtue(h.virtue)&&day(h.created)&&["active","paused","archived"].includes(h.status)&&Array.isArray(h.periods)&&h.periods.length>0&&h.periods.every(p=>p&&day(p.start)&&(p.end===null||day(p.end)&&p.end>=p.start)))||!unique(habits)||habits.filter(h=>h.status==="active").length>3)return false;
 if(!commits.every(c=>id(c.id)&&validText(c.title,100)&&validText(c.purpose)&&validText(c.finish)&&validText(c.next,300)&&validText(c.minimum,300)&&day(c.created)&&day(c.last)&&["active","paused","completed","released"].includes(c.status)&&Array.isArray(c.history)&&c.history.every(h=>h&&day(h.date)&&validText(h.note)&&validText(h.next,300,false)))||!unique(commits)||commits.filter(c=>c.status==="active").length>3)return false;
 return l.logs.every(x=>habits.some(h=>h.id===x.habitId)&&day(x.date)&&["minimum","target","missed","rest"].includes(x.status)&&CAUSES.includes(x.cause)&&(x.feeling===undefined||validText(x.feeling,30,false))&&validText(x.control,1000,false)&&validText(x.next,1000,false)&&validText(x.note,1000,false)&&typeof x.returned==="boolean")&&new Set(l.logs.map(x=>x.habitId+"|"+x.date)).size===l.logs.length
 &&l.days.every(x=>day(x.date)&&Array.isArray(x.gratitude)&&x.gratitude.length<=3&&x.gratitude.every(v=>validText(v,500))&&["intention","focus","evening","win"].every(k=>validText(x[k],2000,false))&&validText(x.focusId,200,false)&&virtue(x.virtue))&&unique(l.days,"date")
 &&l.ideas.every(x=>id(x.id)&&validText(x.text,500)&&day(x.date)&&["parked","promoted","released"].includes(x.status))&&unique(l.ideas)
 &&l.sources.every(x=>id(x.id)&&SOURCES.includes(x.type)&&validText(x.title,200)&&validText(x.source,500,false)&&["understand","question","connect","apply"].every(k=>validText(x[k],4000,false))&&validText(x.understand,4000)&&day(x.date)&&virtue(x.virtue))&&unique(l.sources)
 &&l.weeks.every(x=>day(x.date)&&["gratitude","discipline","resilience","wisdom","awareness","pride","adjustment"].every(k=>validText(x[k],2000,false))&&validText(x.adjustment,2000))&&unique(l.weeks,"date")
 &&l.focus.every(x=>id(x.id)&&day(x.date)&&validText(x.task,300)&&Number.isInteger(x.minutes)&&x.minutes>=1&&x.minutes<=180)&&unique(l.focus)
 &&l.sourceReviews.every(x=>id(x.id)&&l.sources.some(a=>a.id===x.entryId)&&day(x.date)&&validText(x.answer,4000)&&[1,2,3].includes(x.confidence))&&unique(l.sourceReviews)
 &&l.controls.every(x=>id(x.id)&&day(x.date)&&validText(x.event,1000)&&validText(x.control,1000,false)&&validText(x.accept,1000,false)&&validText(x.next,1000,false)&&virtue(x.virtue))&&unique(l.controls);
}
export function saveHabit(s,v,date=localDay()){
 const l=lifeOf(s),old=l.habits.find(h=>h.id===v.id);
 if(!old&&activeHabits(s).length>=3)fail("Limita tus hábitos activos a tres.");
 // Only the name and the smallest version are asked; everything else is optional personalization.
 const title=clean(v.title),minimum=clean(v.minimum);
 const h={id:old?.id||crypto.randomUUID(),title,identity:v.identity||"custom",identityText:clean(v.identityText)||title,cue:clean(v.cue)||clean(v.anyTime)||"Cuando pueda",minimum,target:clean(v.target)||minimum,virtue:v.virtue||"",created:old?.created||date,status:old?.status||"active",periods:old?.periods||[{start:date,end:null}]};
 const next=write(s,"habits",old?l.habits.map(x=>x.id===old.id?h:x):[...l.habits,h]);if(!validLife(next))fail("Completa los campos del hábito.");return next;
}
export function habitStatus(s,habitId,status,date=localDay()){
 const l=lifeOf(s),h=l.habits.find(x=>x.id===habitId);if(!h||!["active","paused","archived"].includes(status)||h.status===status)return s;
 if(status==="active"&&activeHabits(s).length>=3)fail("Limita tus hábitos activos a tres.");
 const periods=h.periods.map(p=>({...p}));if(h.status==="active")periods.at(-1).end=date;if(status==="active")periods.push({start:date,end:null});
 return write(s,"habits",l.habits.map(x=>x.id===habitId?{...h,status,periods}:x));
}
export const didHabit=x=>x?.status==="minimum"||x?.status==="target";
const scheduled=(h,d)=>h.periods.some(p=>p.start<=d&&(p.end===null||d<=p.end));
// A reflection stays part of the day even after the habit is done later that same day.
export const reflectionOf=log=>{for(let x=log;x;x=x.prior)if(x.status==="missed")return x;return null};
// Stumbling is a reflection the person recorded, or a past practice day left with no record. Chosen rest and
// pauses are not stumbles, and neither is the day a habit starts, resumes or pauses.
// One episode runs from the first stumble to the next practice (`back`, null while still open).
export function stumbles(habit,logs,today=localDay()){
 const byDate=new Map(logs.filter(x=>x.habitId===habit.id&&x.date<=today).map(x=>[x.date,x]));
 const silent=d=>d<today&&habit.periods.some(p=>p.start<d&&(p.end===null||d<p.end));
 const first=[habit.created,...byDate.keys()].sort()[0],episodes=[];let open=null;
 for(let d=first;d<=today;d=addDays(d,1)){
  const log=byDate.get(d),found=reflectionOf(log),reflected=found&&!SENSITIVE.includes(found.feeling)?found:null;
  if(!open&&(reflected||!log&&silent(d)))open={start:d,back:null,recorded:false};
  if(open&&reflected)open.recorded=true;
  if(open&&didHabit(log)){episodes.push({...open,back:d});open=null}
 }
 if(open&&(open.recorded||habit.status==="active"))episodes.push(open);
 return episodes;
}
// Every "habitId|date" on which someone came back after stumbling.
export const comebacks=(s,today=localDay())=>{const l=lifeOf(s);return new Set(l.habits.flatMap(h=>stumbles(h,l.logs,today).filter(e=>e.back).map(e=>h.id+"|"+e.back)))};
export function markHabit(s,habitId,status,v={},date=localDay()){
 const l=lifeOf(s),h=l.habits.find(x=>x.id===habitId);if(!h||!scheduled(h,date)||!["minimum","target","missed","rest"].includes(status))fail("Este hábito no está disponible.");
 const old=habitLog(s,habitId,date);
 // Completion only moves forward (minimum -> target); taking it back is the explicit undoHabit.
 if(didHabit(old)&&(!didHabit({status})||old.status==="target"))return s;
 const log={habitId,date,status,cause:CAUSES.includes(v.cause)?v.cause:status==="rest"?"rest":"unknown",...(FEELINGS.includes(v.cause)?{feeling:v.cause}:{}),control:clean(v.control),next:clean(v.next),note:clean(v.note),returned:false,...(old?{prior:old}:{})};
 log.returned=old?.returned||didHabit(log)&&!didHabit(old)&&stumbles(h,[...l.logs.filter(x=>x!==old),log],date).some(e=>e.back===date);
 if(status==="missed"&&!log.next)fail("Elige un pequeño paso para retomar.");
 const next=write(s,"logs",[...l.logs.filter(x=>x.habitId!==habitId||x.date!==date),log]);if(!validLife(next))fail("Revisa los datos del registro.");return next;
}
// Puts the day back exactly as it was before the last mark (nothing, rest, a reflection or the minimum).
export function undoHabit(s,habitId,date=localDay()){
 const l=lifeOf(s),log=habitLog(s,habitId,date);if(!log)return s;
 const rest=l.logs.filter(x=>x!==log);
 const next=write(s,"logs",log.prior?[...rest,{...log.prior,habitId,date}]:rest);if(!validLife(next))fail("Revisa los datos del registro.");return next;
}
// A scheduled yesterday with no record at all: offer a way back instead of showing what piled up.
export function needsReturn(s,habit,date=localDay()){
 const yesterday=addDays(date,-1);
 return habit.created<=yesterday&&scheduled(habit,yesterday)&&!habitLog(s,habit.id,yesterday)&&!habitLog(s,habit.id,date);
}
// Pending: not done and not resting. Reflecting is a way to restart, so that habit stays open, behind the untouched ones.
export const nextPending=(s,date=localDay(),except)=>{const open=activeHabits(s).filter(h=>h.id!==except);return open.find(h=>!habitLog(s,h.id,date))||open.find(h=>habitLog(s,h.id,date)?.status==="missed")||null};
// The one habit Today talks about: the one picked on screen, else the last one marked done, else the next unsettled one.
export function todayHabit(s,date=localDay(),pick){
 const habits=activeHabits(s);
 const picked=pick?.date===date&&habits.find(h=>h.id===pick.id);
 if(picked)return picked;
 const last=[...lifeOf(s).logs].reverse().find(l=>l.date===date&&didHabit(l)&&habits.some(h=>h.id===l.habitId));
 return habits.find(h=>h.id===last?.habitId)||nextPending(s,date)||habits[0]||null;
}
// The "one more?" question: an optional record, so older backups keep validating as they are.
export const validToday=v=>v===undefined||Boolean(v&&typeof v==="object"&&!Array.isArray(v)&&(v.askNext===undefined||typeof v.askNext==="boolean")&&(v.stoppedOn===undefined||v.stoppedOn===""||day(v.stoppedOn)));
export const asksNext=s=>s.today?.askNext!==false;
export const setAskNext=(s,on)=>({...s,today:{...s.today,askNext:Boolean(on),stoppedOn:""}});
export const stopForToday=(s,date=localDay())=>({...s,today:{...s.today,stoppedOn:date}});
export const resumeToday=s=>s.today?.stoppedOn?{...s,today:{...s.today,stoppedOn:""}}:s;
// After a habit is done: offer the next pending one, unless there is none or the person chose to stop.
export function offerNext(s,date=localDay(),pick){
 const habit=todayHabit(s,date,pick);
 if(!habit||!didHabit(habitLog(s,habit.id,date))||!asksNext(s)||s.today?.stoppedOn===date)return null;
 return nextPending(s,date,habit.id);
}
// A percentage from two or three days reads as a verdict; wait for a week of records.
export const CONSISTENCY_DAYS=7;
export function saveDay(s,patch,date=localDay()){
 const l=lifeOf(s),old=dailyRecord(s,date);
 const item={...old,...patch,date};
 if(patch.gratitude)item.gratitude=patch.gratitude.map(clean).filter(Boolean);
 // Once a practice earns XP, subsequent edits keep a substantive entry.
 if(old.intention&&!clean(item.intention)||old.evening&&!clean(item.evening)||old.gratitude.length&&!item.gratitude.length)fail("Conserva al menos una entrada guardada.");
 const next=write(s,"days",[...l.days.filter(x=>x.date!==date),item]);if(!validLife(next))fail("Revisa tu entrada diaria.");return next;
}
export function saveCommitment(s,v,date=localDay()){
 const l=lifeOf(s),old=l.commitments.find(c=>c.id===v.id);
 if(!old&&activeCommitments(s).length>=3)fail("Mantén hasta tres compromisos activos.");
 const c={...old,id:old?.id||crypto.randomUUID(),title:clean(v.title),purpose:clean(v.purpose),finish:clean(v.finish),next:clean(v.next),minimum:clean(v.minimum),created:old?.created||date,last:old?.last||date,status:old?.status||"active",history:old?.history||[]};
 const next=write(s,"commitments",old?l.commitments.map(x=>x.id===c.id?c:x):[...l.commitments,c]);if(!validLife(next))fail("Completa el compromiso y su siguiente paso.");return next;
}
// Long-term commitments lived in `state.commitments`. Copy them into the one list
// that is still shown, keeping the id so this runs once per record. The originals
// are never edited, so older clients and backups still read them.
export function mergeLegacyCommitments(s,date=localDay()){
 if(!Array.isArray(s.commitments)||!s.commitments.length)return s;
 const l=lifeOf(s),known=new Set(l.commitments.map(c=>c.id));
 let active=activeCommitments(s).length;
 const added=[];
 for(const c of s.commitments){
  const title=clean(c?.title).slice(0,100);
  if(!title||!id(c.id)||known.has(c.id))continue;
  known.add(c.id);
  const step=clean(c.smallStep).slice(0,300)||title;
  const status=c.archived?"released":active<3?"active":"paused";
  if(status==="active")active++;
  const created=day(c.createdAt)?c.createdAt:date;
  const history=(Array.isArray(c.checkins)?c.checkins:[]).filter(x=>day(x?.date)&&clean(x.reflection)).map(x=>({date:x.date,note:clean(x.reflection).slice(0,2000),next:""}));
  added.push({id:c.id,title,purpose:clean(c.why).slice(0,2000)||title,finish:title,next:step,minimum:step,created,last:history.at(-1)?.date||created,status,history});
 }
 if(!added.length)return s;
 const merged=write(s,"commitments",[...l.commitments,...added]);
 return validLife(merged)?merged:s;
}
export function commitmentProgress(s,commitmentId,v,date=localDay()){
 const l=lifeOf(s),c=l.commitments.find(x=>x.id===commitmentId);if(!c||c.status!=="active"||!clean(v.note))fail("Registra un paso concreto.");
 const next=clean(v.next)||c.next;const result=write(s,"commitments",l.commitments.map(x=>x.id===c.id?{...c,last:date,next,history:[...c.history,{date,note:clean(v.note),next}]}:x));if(!validLife(result))fail("Revisa el registro de progreso.");return result;
}
export function commitmentStatus(s,commitmentId,status,date=localDay()){
 const l=lifeOf(s),c=l.commitments.find(x=>x.id===commitmentId);if(!c||!["active","paused","completed","released"].includes(status)||status===c.status)return s;
 if(status==="active"&&activeCommitments(s).length>=3)fail("Mantén hasta tres compromisos activos.");
 return write(s,"commitments",l.commitments.map(x=>x.id===c.id?{...c,status,last:date}:x));
}
export function parkIdea(s,value,date=localDay()){const text=clean(value);if(!validText(text,500))fail("Escribe una idea breve.");return write(s,"ideas",[...lifeOf(s).ideas,{id:crypto.randomUUID(),text,date,status:"parked"}])}
export function ideaStatus(s,ideaId,status){if(!["parked","promoted","released"].includes(status))return s;return write(s,"ideas",lifeOf(s).ideas.map(x=>x.id===ideaId?{...x,status}:x))}
export function saveSource(s,v,date=localDay()){const l=lifeOf(s),old=l.sources.find(x=>x.id===v.id);const item={id:old?.id||crypto.randomUUID(),type:v.type,title:clean(v.title),source:clean(v.source),understand:clean(v.understand),question:clean(v.question),connect:clean(v.connect),apply:clean(v.apply),virtue:v.virtue||"",date:old?.date||date};const next=write(s,"sources",old?l.sources.map(x=>x.id===item.id?item:x):[...l.sources,item]);if(!validLife(next))fail("Añade una fuente y explica lo aprendido.");return next}
export function weekStart(date=localDay()){const d=new Date(date+"T12:00:00Z");return addDays(date,-((d.getUTCDay()+6)%7))}
export function saveWeek(s,v,date=localDay()){const key=weekStart(date);const item={date:key};for(const k of ["gratitude","discipline","resilience","wisdom","awareness","pride","adjustment"])item[k]=clean(v[k]);const next=write(s,"weeks",[...lifeOf(s).weeks.filter(w=>w.date!==key),item]);if(!validLife(next))fail("Elige un pequeño ajuste para la semana.");return next}
export function saveControl(s,v,date=localDay()){const x={id:crypto.randomUUID(),date,event:clean(v.event),control:clean(v.control),accept:clean(v.accept),next:clean(v.next),virtue:v.virtue||""};const next=write(s,"controls",[...lifeOf(s).controls,x]);if(!validLife(next))fail("Describe lo que pasó.");return next}
export function saveFocus(s,task,minutes,date=localDay()){const x={id:crypto.randomUUID(),date,task:clean(task),minutes};const next=write(s,"focus",[...lifeOf(s).focus,x]);if(!validLife(next))fail("Registra al menos un minuto de enfoque.");return next}
export function lifeXP(s,date){const l=lifeOf(s);const logs=l.logs.filter(x=>!date||x.date===date),days=l.days.filter(x=>!date||x.date===date);return logs.reduce((n,x)=>n+(didHabit(x)?(x.status==="target"?15:10)+(x.returned?10:0):0),0)+days.reduce((n,x)=>n+(x.intention?5:0)+(x.evening?15:0)+(x.gratitude.length?5:0),0)}
export function lifeStats(s,today=localDay(),window=30){
 const l=lifeOf(s),start=addDays(today,1-window),past=addDays(today,-1);
 let opportunities=0,completed=0,rest=0;const causes={},virtues=Object.fromEntries(VIRTUES.map(v=>[v,0]));const recovery=[];
 for(const h of l.habits){
  const logs=l.logs.filter(x=>x.habitId===h.id&&x.date<=today).sort((a,b)=>a.date.localeCompare(b.date));
  for(let i=0;i<window;i++){const date=addDays(start,i);if(!scheduled(h,date))continue;const log=logs.find(x=>x.date===date);if(log?.status==="rest"||!didHabit(log)&&SENSITIVE.includes(reflectionOf(log)?.feeling)){rest++;continue;}if(date<=past||log){opportunities++;if(didHabit(log)){completed++;if(h.virtue)virtues[h.virtue]++}}}
  for(const x of logs){const r=x.date>=start&&reflectionOf(x);if(r&&!SENSITIVE.includes(r.feeling)){const key=r.feeling||r.cause;causes[key]=(causes[key]||0)+1}}
  for(const e of stumbles(h,logs,today))if((e.back||e.start)>=start)recovery.push(e.back?Math.round((Date.parse(e.back)-Date.parse(e.start))/86400000):null);
 }
 const days=l.days.filter(x=>x.date>=start&&x.date<=today);for(const x of days)if(x.virtue&&(x.intention||x.evening))virtues[x.virtue]++;
 const recovered=recovery.filter(n=>n!==null);return {opportunities,completed,rest,consistency:opportunities&&new Set(l.logs.filter(x=>x.date<=today).map(x=>x.date)).size>=CONSISTENCY_DAYS?Math.round(completed/opportunities*100):null,recoveryRate:recovery.length?Math.round(recovered.length/recovery.length*100):null,nextDayRecovery:recovered.filter(n=>n===1).length,recoveryCount:recovered.length,recoveryTotal:recovery.length,recoveryTime:recovered.length?Math.round(recovered.reduce((a,b)=>a+b,0)/recovered.length*10)/10:null,gratitude:days.filter(x=>x.gratitude.length).length,causes,virtues};
}

export const sourceSchedule=(s,source)=>reviewSchedule({reviews:lifeOf(s).sourceReviews},source);
export const dueSources=(s,date=localDay())=>lifeOf(s).sources.filter(x=>sourceSchedule(s,x).due<=date);
export function saveSourceReview(s,sourceId,answer,confidence,date=localDay()){
 const source=lifeOf(s).sources.find(x=>x.id===sourceId),response=clean(answer),score=Number(confidence);
 if(!source||sourceSchedule(s,source).due>date||response.length<12||!validText(response,4000)||![1,2,3].includes(score))fail("Escribe lo que recuerdas y selecciona tu nivel de confianza.");
 return write(s,"sourceReviews",[...lifeOf(s).sourceReviews,{id:crypto.randomUUID(),entryId:sourceId,date,answer:response,confidence:score}]);
}
