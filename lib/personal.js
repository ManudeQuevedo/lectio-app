import {localDay,addDays} from "./growth.js";
export const KINDS=["decision","boundary","practice","reflection","presence","repair","partnership","memory","letter","legacy"];
export const MOTIVES=["values","approval","guilt","rejection","conflict","uncertain"];
export const PRACTICES=["preference","pause","opinion","decline","brief","need","maintain","conversation"];
const SCORE={decision:5,boundary:15,practice:10,reflection:15};
const clean=x=>typeof x==="string"?x.trim():"";
const txt=(x,n=2000)=>typeof x==="string"&&x.length<=n;
const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T12:00:00Z"))&&new Date(x+"T12:00:00Z").toISOString().slice(0,10)===x;
const validList=(a,n,m)=>Array.isArray(a)&&a.length<=n&&a.every(x=>txt(x,m)&&x.trim().length);
export const personalOf=s=>({records:[],principles:[],fatherPrinciples:[],partnerPrinciples:[],responses:[],...(s.personal||{})});
const fields=["title","situation","wanted","action","fear","control","next","empathy","accept","note"];
export function validPersonal(s){
 if(s.personal===undefined)return true;
 if(!s.personal||typeof s.personal!=="object"||Array.isArray(s.personal))return false;
 const p=personalOf(s);
 return validList(p.principles,20,300)&&validList(p.fatherPrinciples,20,300)&&validList(p.partnerPrinciples,20,300)&&validList(p.responses,20,500)
 &&Array.isArray(p.records)&&p.records.every(r=>r&&txt(r.id,100)&&r.id&&day(r.date)&&KINDS.includes(r.kind)&&fields.every(k=>txt(r[k],k==="title"?200:4000))&&r.title.trim()
 &&(r.motive===""||MOTIVES.includes(r.motive))&&(r.practice===""||PRACTICES.includes(r.practice))
 &&["before","after"].every(k=>r[k]===null||Number.isInteger(r[k])&&r[k]>=0&&r[k]<=5)
 &&Array.isArray(r.answers)&&r.answers.length<=5&&Array.from(r.answers).every(a=>["yes","no","unsure"].includes(a))
 &&typeof r.maintained==="boolean"&&typeof r.confirmed==="boolean")&&new Set(p.records.map(r=>r.id)).size===p.records.length;
}
export function savePersonalRecord(s,v,date=localDay()){
 const p=personalOf(s),old=p.records.find(r=>r.id===v.id);
 const record={id:old?.id||crypto.randomUUID(),date:old?.date||date,kind:old?.kind||v.kind};
 for(const k of fields)record[k]=clean(v[k]);
 for(const k of ["before","after"])record[k]=v[k]===""||v[k]==null?null:Number(v[k]);
 record.motive=v.motive||"";record.practice=v.practice||"";record.answers=v.answers||[];record.maintained=Boolean(v.maintained);record.confirmed=Boolean(v.confirmed);
 if(record.kind==="decision"&&(record.answers.length!==5||!Array.from(record.answers).every(a=>["yes","no","unsure"].includes(a))))throw Error("Complete the five decision prompts.");
 if(!record.title||!record.note&&!record.action&&!record.situation&&!record.next)throw Error("Write a title and a meaningful reflection.");
 const next={...s,personal:{...p,records:old?p.records.map(r=>r.id===old.id?record:r):[...p.records,record]}};
 if(!validPersonal(next))throw Error("Check your entry.");return next;
}
export function deletePersonalRecord(s,id){const p=personalOf(s);return {...s,personal:{...p,records:p.records.filter(r=>r.id!==id)}}}
export function savePersonalList(s,key,items){
 if(!["principles","fatherPrinciples","partnerPrinciples","responses"].includes(key))throw Error("Invalid list.");
 const next={...s,personal:{...personalOf(s),[key]:items.map(clean).filter(Boolean)}};
 if(!validPersonal(next))throw Error("Keep at most twenty short entries.");return next;
}
// Points recognize deliberate practices only, never the quality of relationships.
export function personalXP(s,date){const best={};for(const r of personalOf(s).records){if((date&&r.date!==date)||!r.confirmed||!SCORE[r.kind])continue;const score=r.kind==="boundary"&&r.maintained?20:SCORE[r.kind],key=r.date+"|"+r.kind;best[key]=Math.max(best[key]||0,score)}const totals={};for(const [k,n] of Object.entries(best)){const d=k.split("|")[0];totals[d]=(totals[d]||0)+n}return Object.values(totals).reduce((n,v)=>n+Math.min(v,40),0)}
export function autonomyStats(s,date=localDay(),period=30){
 const start=addDays(date,1-period),records=personalOf(s).records.filter(r=>r.date>=start&&r.date<=date&&SCORE[r.kind]),motives={};
 for(const r of records)if(r.motive)motives[r.motive]=(motives[r.motive]||0)+1;
 const paired=records.filter(r=>r.before!==null&&r.after!==null),mean=k=>paired.length?Math.round(paired.reduce((n,r)=>n+r[k],0)/paired.length*10)/10:null;
 return {decisions:records.filter(r=>r.kind==="decision"&&r.confirmed).length,boundaries:records.filter(r=>r.kind==="boundary"&&r.confirmed).length,maintained:records.filter(r=>r.kind==="boundary"&&r.maintained&&r.confirmed).length,practices:records.filter(r=>r.kind==="practice"&&r.confirmed).length,motives,before:mean("before"),after:mean("after"),paired:paired.length};
}

// Keep legacy fatherPrinciples storage for existing accounts; the label is contextual.
export function identitySections(gender,parent,partner=false){
 const family=gender==="woman"?["The mother I want to be for my children","La madre que quiero ser para mis hijos"]:gender==="man"?["The father I want to be for my children","El padre que quiero ser para mis hijos"]:["The parent I want to be for my children","La persona que quiero ser como madre, padre o cuidador/a"];
 return [["principles","What I want to work on in myself","Lo que quiero trabajar en mí"],...(parent==="yes"?[["fatherPrinciples",...family]]:[]),...(partner?[["partnerPrinciples","Who I am and want to be for my partner","La persona que soy y quiero ser para mi pareja/esposo(a)"]]:[])]
}
// Sections to show for saved data: what the saved context allows, plus any list that already has content (never hide what a person wrote).
export function visibleIdentitySections(state,partner=false){
 const p=personalOf(state),all=identitySections(state.onboarding?.gender,"yes",true);
 const allowed=new Set(identitySections(state.onboarding?.gender,state.lifeContext?.parent,partner).map(x=>x[0]));
 return all.filter(x=>allowed.has(x[0])||p[x[0]].length>0);
}
// `allow` is {parent,partner}; a bare boolean keeps the old meaning (parent only). Family-related lists are saved only when the saved context allows them.
export function saveIdentityPrinciples(state,values,allow){
 const {parent=false,partner=false}=typeof allow==="object"&&allow?allow:{parent:!!allow};
 let next=state;
 for(const key of ["principles",...(partner?["partnerPrinciples"]:[]),...(parent?["fatherPrinciples"]:[])]){
  if(typeof values?.[key]!=="string")continue;
  next=savePersonalList(next,key,values[key].split("\n"));
 }
 return next;
}
