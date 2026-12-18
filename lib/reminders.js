export const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export function emptyReminder(){return {title:"",at_time:"20:00",frequency:"daily",weekdays:[new Date().getDay()],starts_on:localDate(),ends_on:"",timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",active:true}}
export function validReminder(r){
 const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
 try{new Intl.DateTimeFormat("en",{timeZone:r.timezone})}catch{return false}
 return typeof r.title==="string"&&r.title.trim().length>0&&r.title.trim().length<=100&&/^([01]\d|2[0-3]):[0-5]\d$/.test(r.at_time)&&["once","daily","weekly"].includes(r.frequency)&&date(r.starts_on)&&(!r.ends_on||(date(r.ends_on)&&r.ends_on>=r.starts_on))&&(r.frequency!=="weekly"||(Array.isArray(r.weekdays)&&r.weekdays.length>0&&r.weekdays.every(n=>Number.isInteger(n)&&n>=0&&n<=6)));
}
export function reminderPayload(r){return {title:r.title.trim(),at_time:r.at_time,frequency:r.frequency,weekdays:r.frequency==="weekly"?[...new Set(r.weekdays)]:[],starts_on:r.starts_on,ends_on:r.frequency==="once"?r.starts_on:r.ends_on||null,timezone:r.timezone,active:r.active}}
