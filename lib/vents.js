import {localDay} from "./growth.js";
// The "Let it out" space: one optional record inside the encrypted workspace. Nothing here is counted,
// scored or analysed. Consent is kept with the entries because this can be health data.
export const VENT_MAX=5000;
const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T12:00:00Z"));
export const ventsOf=s=>({consent:"",entries:[],...(s.vents||{})});
export const validVents=v=>v===undefined||Boolean(v&&typeof v==="object"&&!Array.isArray(v)&&(v.consent===""||day(v.consent))&&Array.isArray(v.entries)&&v.entries.every(x=>x&&typeof x.id==="string"&&x.id&&day(x.date)&&typeof x.text==="string"&&x.text.trim()&&x.text.length<=VENT_MAX)&&new Set(v.entries.map(x=>x.id)).size===v.entries.length);
export const acceptVents=(s,date=localDay())=>({...s,vents:{...ventsOf(s),consent:date}});
export function saveVent(s,text,date=localDay()){
 const v=ventsOf(s),clean=typeof text==="string"?text.trim():"";
 if(!v.consent||!clean||clean.length>VENT_MAX)throw Error("Invalid entry.");
 return {...s,vents:{...v,entries:[...v.entries,{id:crypto.randomUUID(),date,text:clean}]}};
}
export const deleteVent=(s,id)=>({...s,vents:{...ventsOf(s),entries:ventsOf(s).entries.filter(x=>x.id!==id)}});
