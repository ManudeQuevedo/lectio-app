"use client";
import {useEffect,useRef,useState} from "react";
import {Bell,BellOff,Plus,Pencil,Trash2} from "lucide-react";
import {usePreferences} from "@/components/preferences";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {Input,Select} from "@/components/ui/input";
import {createWellbeingReminders,scheduleFor} from "@/lib/wellbeing";
import {emptyReminder,validReminder,reminderPayload} from "@/lib/reminders";
const supported=()=>typeof window!=="undefined"&&window.isSecureContext&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
const DEFAULT_PREFS={max_per_day:2,quiet_start:"22:00",quiet_end:"08:00",respect_calendar:true,skip_when_done:true,adaptive:true,paused_until:null};
async function subscription(){if(!supported())return null;const reg=await navigator.serviceWorker.getRegistration();return reg?await reg.pushManager.getSubscription():null}
export async function disconnectDevice(client,userId){
 const sub=await subscription();if(!sub)return;
 const {error}=await client.from("lectio_push_subscriptions").delete().eq("endpoint",sub.endpoint).eq("user_id",userId);
 // An expired subscription cannot deliver even if the server cleanup fails.
 const removed=await sub.unsubscribe();if(error&&!removed)throw error;
}
function decode(key){return Uint8Array.from(atob(key.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-key.length%4)%4)),c=>c.charCodeAt(0))}
export default function ReminderSettings({client,user,vapidKey,wellbeing}){
 const {language}=usePreferences(),en=language==="en",say=(a,b)=>en?a:b;
 const [rows,setRows]=useState([]),[form,setForm]=useState(null),[device,setDevice]=useState("loading"),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[loaded,setLoaded]=useState(false),[prefs,setPrefs]=useState(DEFAULT_PREFS),[prefsReady,setPrefsReady]=useState(false);
 const lock=useRef(false);
 async function loadPrefs(){
  try{
   const {data,error}=await client.from("lectio_notification_prefs").select("max_per_day,quiet_start,quiet_end,respect_calendar,skip_when_done,adaptive,paused_until").eq("user_id",user.id).maybeSingle();
   if(!error){if(data)setPrefs({...DEFAULT_PREFS,...data,quiet_start:data.quiet_start?data.quiet_start.slice(0,5):"",quiet_end:data.quiet_end?data.quiet_end.slice(0,5):""});setPrefsReady(true)}
  }catch{}
 }
 async function savePrefs(patch){
  const next={...prefs,...patch};setPrefs(next);
  await run(async()=>{
   const qs=next.quiet_start&&next.quiet_end?next.quiet_start:null;
   const qe=next.quiet_start&&next.quiet_end?next.quiet_end:null;
   const {error}=await client.from("lectio_notification_prefs").upsert({user_id:user.id,max_per_day:Number(next.max_per_day)||2,quiet_start:qs,quiet_end:qe,respect_calendar:Boolean(next.respect_calendar),skip_when_done:Boolean(next.skip_when_done),adaptive:Boolean(next.adaptive),paused_until:next.paused_until||null},{onConflict:"user_id"});
   if(error)throw error;
   setMessage(say("Calm notification preferences saved.","Preferencias de notificaciones guardadas."));
  });
 }
 async function load(){
  const {data,error}=await client.from("lectio_reminders").select("*").eq("user_id",user.id).order("at_time");
  if(error){setMessage(say("Reminders are not available yet. Try again later.","Los recordatorios aún no están disponibles. Intenta más tarde."));return}
  setRows(data||[]);setLoaded(true);
 }
 useEffect(()=>{let live=true;load();loadPrefs();(async()=>{try{
  if(!supported()){if(live)setDevice("unsupported");return}
  const sub=await subscription();if(!live)return;
  if(!sub){setDevice(Notification.permission==="denied"?"denied":"off");return}
  const {data,error}=await client.from("lectio_push_subscriptions").select("endpoint").eq("user_id",user.id).eq("endpoint",sub.endpoint).maybeSingle();
  if(live)setDevice(!error&&data?"on":"off");
 }catch{if(live)setDevice("off")}})();return()=>{live=false}},[user.id]);
 async function run(action){if(lock.current)return;lock.current=true;setBusy(true);setMessage("");try{await action()}catch{setMessage(say("Could not complete the request. Try again.","No se pudo completar la solicitud. Intenta nuevamente."))}finally{lock.current=false;setBusy(false)}}
 async function enable(){await run(async()=>{
  if(!vapidKey||!supported())return;
  const permission=await Notification.requestPermission();if(permission!=="granted"){setDevice(permission==="denied"?"denied":"off");return}
  await navigator.serviceWorker.register("/sw.js");
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(vapidKey)});
  const json=sub.toJSON();
  const {error}=await client.from("lectio_push_subscriptions").upsert({user_id:user.id,endpoint:sub.endpoint,p256dh:json.keys?.p256dh,auth:json.keys?.auth},{onConflict:"endpoint"});
  if(error){await sub.unsubscribe();throw error}setDevice("on");
 });}
 async function disable(){await run(async()=>{await disconnectDevice(client,user.id);setDevice("off")})}
 async function save(e){e.preventDefault();if(!form||!validReminder(form)){setMessage(say("Check your schedule and dates.","Revisa el horario y las fechas."));return}
 await run(async()=>{const payload=reminderPayload(form);
 const q=form.id?client.from("lectio_reminders").update(payload).eq("id",form.id).eq("user_id",user.id):client.from("lectio_reminders").insert({...payload,user_id:user.id});
 const {error}=await q;if(error)throw error;setForm(null);await load()})}
 async function update(row,remove=false){await run(async()=>{const query=remove?client.from("lectio_reminders").delete():client.from("lectio_reminders").update({active:!row.active});const {error}=await query.eq("id",row.id).eq("user_id",user.id);if(error)throw error;await load()})}
 const field=(key,value)=>setForm(f=>({...f,[key]:value}));
 const weekdays=Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(en?"en":"es",{weekday:"short",timeZone:"UTC"}).format(new Date(Date.UTC(2024,0,7+i))));
 return <Card className="p-5 sm:p-6"><h2 className="font-serif text-xl font-semibold">{say("Profile & reminders","Perfil y recordatorios")}</h2><p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p>
 <div className="mt-5 grid gap-3 border-b border-border pb-5"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Bell size={18}/><span className="font-medium">{say("Device notifications","Notificaciones del dispositivo")}</span></div>
 {device==="on"?<Button variant="outline" size="sm" disabled={busy} onClick={disable}><BellOff/>{say("Disable","Desactivar")}</Button>:<Button size="sm" disabled={busy||!vapidKey||["unsupported","denied","loading"].includes(device)} onClick={enable}>{say("Enable notifications","Activar notificaciones")}</Button>}</div>
 <p className="text-sm text-muted-foreground">{device==="on"?say("Enabled on this device. Reminders can appear on your lock screen.","Activadas en este dispositivo. Los recordatorios pueden aparecer en la pantalla bloqueada."):device==="denied"?say("Allow notifications in your browser or device settings.","Permite las notificaciones en los ajustes del navegador o dispositivo."):device==="unsupported"?say("On iPhone or iPad, install Melior from Safari to the Home Screen, then open it there. Other browsers must support Web Push.","En iPhone o iPad, instala Melior desde Safari en la pantalla de inicio y ábrela desde allí. Otros navegadores deben admitir Web Push."):!vapidKey?say("Push is awaiting server setup.","Las notificaciones esperan configuración del servidor."):say("Enable on each device where you want to receive reminders.","Activa en cada dispositivo donde quieras recibir recordatorios.")}</p></div>
 <div className="mt-5 flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">{say("Your reminders","Tus recordatorios")}</h3><Button size="sm" variant="outline" disabled={busy||!loaded} onClick={()=>setForm(emptyReminder())}><Plus/>{say("New reminder","Nuevo recordatorio")}</Button></div>
 {form&&<form className="mt-4 grid gap-4 rounded-[2px] border border-border p-3 sm:p-4" onSubmit={save}><label className="grid gap-1 text-sm">{say("Reminder name","Nombre del recordatorio")}<Input required maxLength={100} value={form.title} onChange={e=>field("title",e.target.value)} placeholder={say("Read 15 pages","Leer 15 páginas")}/></label>
 <div className="grid gap-3 sm:grid-cols-2"><label className="grid min-w-0 gap-1 text-sm">{say("Time","Hora")}<Input type="time" required value={form.at_time} onChange={e=>field("at_time",e.target.value)}/></label><label className="grid gap-1 text-sm">{say("Frequency","Frecuencia")}<Select value={form.frequency} onChange={e=>field("frequency",e.target.value)}><option value="once">{say("Once","Una vez")}</option><option value="daily">{say("Daily","Diario")}</option><option value="weekly">{say("Weekly","Semanal")}</option></Select></label></div>
 {form.frequency==="weekly"&&<fieldset className="flex flex-wrap gap-2"><legend className="mb-2 text-sm">{say("Days of the week","Días de la semana")}</legend>{weekdays.map((day,i)=><Button key={i} type="button" size="sm" aria-pressed={form.weekdays.includes(i)} variant={form.weekdays.includes(i)?"default":"outline"} onClick={()=>field("weekdays",form.weekdays.includes(i)?form.weekdays.filter(n=>n!==i):[...form.weekdays,i])}>{day}</Button>)}</fieldset>}
 <div className="grid gap-3 sm:grid-cols-2"><label className="grid min-w-0 gap-1 text-sm">{say("Starts on","Inicio")}<Input type="date" required value={form.starts_on} onChange={e=>field("starts_on",e.target.value)}/></label>{form.frequency!=="once"&&<label className="grid min-w-0 gap-1 text-sm">{say("Ends on (optional)","Fin (opcional)")}<Input type="date" min={form.starts_on} value={form.ends_on} onChange={e=>field("ends_on",e.target.value)}/></label>}</div>
 <label className="grid gap-1 text-sm">{say("Time zone","Zona horaria")}<Input value={form.timezone} required maxLength={100} onChange={e=>field("timezone",e.target.value)}/></label><div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy}>{say("Save reminder","Guardar recordatorio")}</Button><Button type="button" variant="ghost" disabled={busy} onClick={()=>setForm(null)}>{say("Cancel","Cancelar")}</Button></div></form>}
 {wellbeing?.enabled&&<div className="mt-3 grid gap-2"><p className="text-xs text-muted-foreground">{say("Apply missing times from your wellbeing plan. Review, pause or delete existing reminders below.","Aplica horarios faltantes de tu plan de bienestar. Revisa, pausa o elimina los avisos existentes abajo.")}</p><Button variant="outline" size="sm" disabled={busy||!loaded||!scheduleFor(wellbeing,language).length} onClick={()=>run(async()=>{const n=await createWellbeingReminders(client,user.id,wellbeing,language);await load();setMessage(n+" "+say("new reminders created.","nuevos avisos creados."))})}>{say("Apply wellbeing schedule","Aplicar horario de bienestar")}</Button></div>}
 <div className="mt-3 grid gap-2">{rows.map(row=><div key={row.id} className="flex flex-wrap items-center gap-2 rounded-[2px] border border-border p-3"><div className="min-w-0 flex-1"><p className="break-words font-medium">{row.title}</p><p className="text-xs text-muted-foreground">{row.at_time.slice(0,5)} · {row.frequency==="once"?say("Once","Una vez"):row.frequency==="daily"?say("Daily","Diario"):row.weekdays.map(i=>weekdays[i]).join(", ")} · {row.timezone}</p><p className="text-xs text-muted-foreground">{row.starts_on}{row.ends_on?" – "+row.ends_on:""}</p></div><Button variant="outline" size="sm" disabled={busy} onClick={()=>update(row)}>{row.active?say("Pause","Pausar"):say("Resume","Reanudar")}</Button><Button variant="ghost" size="icon" disabled={busy} aria-label={say("Edit","Editar")} onClick={()=>setForm({...row,at_time:row.at_time.slice(0,5),ends_on:row.ends_on||""})}><Pencil/></Button><Button variant="ghost" size="icon" disabled={busy} aria-label={say("Delete","Eliminar")} onClick={()=>{if(confirm(say("Delete this reminder?","¿Eliminar este recordatorio?")))update(row,true)}}><Trash2/></Button></div>)}</div>
 {loaded&&!rows.length&&!form&&<p className="mt-3 text-sm text-muted-foreground">{say("No reminders yet.","Aún no hay recordatorios.")}</p>}
 {prefsReady&&<div className="mt-6 grid gap-3 border-t border-border pt-5">
  <h3 className="font-medium">{say("Calm notifications (low friction)","Notificaciones sin fricción")}</h3>
  <p className="text-xs text-muted-foreground">{say("Automatically pauses when you already practiced today, during quiet hours, during calendar meetings, or if you need a break.","Se pausan automáticamente si ya avanzaste hoy, en horario de silencio, durante juntas del calendario o si necesitas un descanso.")}</p>
  <div className="flex flex-wrap gap-2">
   <Button size="sm" variant="outline" disabled={busy} onClick={()=>savePrefs({paused_until:new Date(Date.now()+24*3600000).toISOString()})}>{say("Pause 24 h","Pausar 24 h")}</Button>
   <Button size="sm" variant="outline" disabled={busy} onClick={()=>savePrefs({paused_until:new Date(Date.now()+3*24*3600000).toISOString()})}>{say("Pause 3 days","Pausar 3 días")}</Button>
   {prefs.paused_until&&new Date(prefs.paused_until)>new Date()&&<Button size="sm" variant="secondary" disabled={busy} onClick={()=>savePrefs({paused_until:null})}>{say("Resume now","Reanudar ahora")}</Button>}
  </div>
  <div className="grid gap-3 sm:grid-cols-3">
   <label className="grid gap-1 text-xs text-muted-foreground">{say("Max per day","Máximo por día")}<Input type="number" min="1" max="10" value={prefs.max_per_day} onChange={e=>setPrefs(p=>({...p,max_per_day:e.target.value}))}/></label>
   <label className="grid gap-1 text-xs text-muted-foreground">{say("Quiet start","Silencio desde")}<Input type="time" value={prefs.quiet_start} onChange={e=>setPrefs(p=>({...p,quiet_start:e.target.value}))}/></label>
   <label className="grid gap-1 text-xs text-muted-foreground">{say("Quiet end","Silencio hasta")}<Input type="time" value={prefs.quiet_end} onChange={e=>setPrefs(p=>({...p,quiet_end:e.target.value}))}/></label>
  </div>
  <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="lectio-checkbox" checked={prefs.skip_when_done} onChange={e=>setPrefs(p=>({...p,skip_when_done:e.target.checked}))}/>{say("Skip reminders if I already read today","Omitir si ya leí hoy")}</label>
  <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="lectio-checkbox" checked={prefs.respect_calendar} onChange={e=>setPrefs(p=>({...p,respect_calendar:e.target.checked}))}/>{say("Defer reminders during calendar meetings","Posponer durante juntas del calendario")}</label>
  <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="lectio-checkbox" checked={prefs.adaptive} onChange={e=>setPrefs(p=>({...p,adaptive:e.target.checked}))}/>{say("Slow down automatically after ignored days","Reducir frecuencia automáticamente si hay imprevistos")}</label>
  <Button size="sm" variant="outline" className="w-fit" disabled={busy} onClick={()=>savePrefs({})}>{say("Save calm rules","Guardar reglas")}</Button>
 </div>}
 {message&&<p className="mt-3 text-sm" role="status">{message}</p>}</Card>
}

