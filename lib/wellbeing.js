import {isEncryptedText} from "./crypto.js";
import {emptyReminder,reminderPayload,validReminder} from "./reminders.js";
export const AGE_RANGES=["18-29","30-44","45-59","60-64","65+","private"];
export const defaultWellbeing=()=>({age:"private",work:"private",interval:60,workStart:"09:00",workEnd:"17:00",workdays:[1,2,3,4,5],meals:[],medications:[],enabled:false});
const timeOK=t=>typeof t==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
const clock=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
export function validWellbeing(v){return v===undefined||Boolean(v&&AGE_RANGES.includes(v.age)&&["seated","moving","mixed","private"].includes(v.work)&&[30,45,60,90,120].includes(v.interval)&&timeOK(v.workStart)&&timeOK(v.workEnd)&&mins(v.workEnd)>mins(v.workStart)&&Array.isArray(v.workdays)&&v.workdays.length>=1&&v.workdays.length<=7&&new Set(v.workdays).size===v.workdays.length&&v.workdays.every(n=>Number.isInteger(n)&&n>=0&&n<=6)&&["meals","medications"].every(k=>Array.isArray(v[k])&&v[k].length<=6&&v[k].every(timeOK)&&new Set(v[k]).size===v[k].length)&&typeof v.enabled==="boolean")}
export function ageGuidance(age){
 if(age==="private"||!AGE_RANGES.includes(age))return null;
 return {steps:age==="60-64"||age==="65+"?"6,000–8,000":"8,000–10,000",focus:({"18-29":["Build regular movement and strength.","Construye constancia y fuerza."],"30-44":["Balance movement, recovery and daily responsibilities.","Equilibra movimiento, recuperación y responsabilidades."],"45-59":["Maintain strength, mobility and gradual aerobic activity.","Mantén fuerza, movilidad y actividad aeróbica gradual."],"60-64":["Prioritize mobility and maintain strength as tolerated.","Prioriza movilidad y conserva fuerza según tolerancia."],"65+":["Include balance, strength and safe mobility.","Incluye equilibrio, fuerza y movilidad segura."]})[age]};
}
export function scheduleFor(v,language="en",base=emptyReminder()){
 if(!validWellbeing(v)||!v?.enabled)return [];
 const es=language==="es",out=[];
 const add=(at_time,title,weekdays)=>out.push(reminderPayload({...base,at_time,title,frequency:weekdays?"weekly":"daily",weekdays:weekdays||[]}));
 if(v.work==="seated"||v.work==="mixed")for(let n=mins(v.workStart)+v.interval;n<mins(v.workEnd);n+=v.interval)add(clock(n),es?"Pausa de movimiento":"Movement break",v.workdays);
 for(const t of v.meals){const n=mins(t)+15;if(n<1440)add(clock(n),es?"Paseo después de comer":"After-meal walk")}
 for(const t of v.medications)add(t,es?"Recordatorio personal":"Personal reminder");
 return out.filter((r,i)=>out.findIndex(x=>x.title===r.title&&x.at_time===r.at_time)===i);
}
export async function createWellbeingReminders(client,userId,profile,language,cipher){
 if(!cipher)throw Error("Vault required");
 const desired=scheduleFor(profile,language);
 if(!desired.length)return 0;
 const {data,error}=await client.from("lectio_reminders").select("title,at_time,frequency,weekdays,timezone").eq("user_id",userId);
 if(error)throw error;
 const existing=await Promise.all((data||[]).map(async x=>({...x,title:await cipher.decryptText(x.title)})));
 const rows=desired.filter(r=>!existing.some(x=>x.title===r.title&&String(x.at_time).slice(0,5)===r.at_time&&x.frequency===r.frequency&&x.timezone===r.timezone&&JSON.stringify([...(x.weekdays||[])].sort())===JSON.stringify([...r.weekdays].sort())));
 if(rows.length){const {error}=await client.from("lectio_reminders").insert(await Promise.all(rows.map(async r=>({...r,user_id:userId,title:await cipher.encryptText(r.title)}))));if(error)throw error}
 return rows.length;
}

/** Migrate only the owner's plaintext titles, preserving concurrent edits. */
// The daily reminder offered when someone says they forgot. Asking twice for the same hour keeps one.
export async function createHabitReminder(client,userId,title,at,cipher){
 if(!cipher)throw Error("Vault required");
 const reminder={...emptyReminder(),title:String(title).slice(0,100),at_time:at};
 if(!validReminder(reminder))throw Error("Invalid reminder");
 const existing=await readPrivateReminders(client,userId,cipher);
 const same=existing.find(x=>x.title===reminder.title.trim()&&String(x.at_time).slice(0,5)===at&&x.frequency==="daily");
 if(same){if(!same.active){const {error}=await client.from("lectio_reminders").update({active:true}).eq("id",same.id).eq("user_id",userId);if(error)throw error}return}
 const payload=reminderPayload(reminder);
 const {error}=await client.from("lectio_reminders").insert({...payload,title:await cipher.encryptText(payload.title),user_id:userId});
 if(error)throw error;
}
export async function readPrivateReminders(client,userId,cipher){
 if(!cipher)throw Error("Vault required");
 const {data,error}=await client.from("lectio_reminders").select("*").eq("user_id",userId).order("at_time");
 if(error)throw error;
 return Promise.all((data||[]).map(async row=>{
  if(row.user_id!==userId)throw Error("Unexpected owner");
  if(isEncryptedText(row.title))return {...row,title:await cipher.decryptText(row.title)};
  const ciphertext=await cipher.encryptText(row.title);
  const {data:updated,error}=await client.from("lectio_reminders").update({title:ciphertext}).eq("id",row.id).eq("user_id",userId).eq("title",row.title).select("id").maybeSingle();
  if(error||!updated)throw Error("Reminder migration requires retry");
  return row;
 }));
}
