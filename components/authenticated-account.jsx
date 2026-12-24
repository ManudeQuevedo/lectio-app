"use client";
import {useEffect,useRef,useState} from "react";
import {purgeLegacyCalendarConnections} from "@/lib/calendar-client";
import {Download} from "@/components/icons";
import {AccountSettings} from "@/components/account-settings";
import ReminderSettings,{disconnectDevice,enableDevice} from "@/components/reminder-settings";
import {RemindContext} from "@/components/life";
import {createHabitReminder} from "@/lib/wellbeing";
import {createWellbeingReminders,readPrivateReminders} from "@/lib/wellbeing";
import Onboarding from "@/components/onboarding";
import RegistrationIdentity from "@/components/registration-identity";
import dynamic from "next/dynamic";
import {registrationNeeded,introNeeded,beginIntroduction,finishIntroduction} from "@/lib/welcome";
import EntryHalo from "@/components/entry-halo";
import {entryMotionAllowed} from "@/lib/entry-motion";
import Lectio from "@/components/lectio";
import VaultGate from "@/components/vault-gate";
import {forgetDeviceKey} from "@/lib/vault-store";
import {usePreferences} from "@/components/preferences";
import {Button} from "@/components/ui/button";
import WorkspaceLoading from "@/components/workspace-loading";
import {saveIdentityPrinciples} from "@/lib/personal";
import {hasPartnerContext} from "@/lib/life-context";
import {habitFromStarter} from "@/lib/habit-starters";
import {saveHabit} from "@/lib/life";
import {seed,firstName,clearLegacyStarterRatings} from "@/lib/reading";
import {readState,initializeState,saveState,readDraft,storeDraft,clearDraft} from "@/lib/cloud-state";
const WelcomeIntro=dynamic(()=>import("@/components/welcome-intro"),{loading:()=> <WorkspaceLoading/>});
function download(state){if(!confirm("This file may contain private information. Keep it safe. / Este archivo puede contener información privada. Protégelo."))return;const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="melior-draft.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function AccountInner({client,user,features,welcomeOnEntry=false,cipher=null,accessToken=""}){const {t,setPalette,language}=usePreferences();const id=user.id;const [data,setData]=useState(null),[status,setStatus]=useState("loading"),[error,setError]=useState(""),[epoch,setEpoch]=useState(0);const [registeredIdentity,setRegisteredIdentity]=useState(null);const [introSeen,setIntroSeen]=useState(false),introOutcome=useRef(null);const [welcomeStage,setWelcomeStage]=useState(null),[reminderIssue,setReminderIssue]=useState(false);const entryHandled=useRef(false);const revision=useRef(null),current=useRef(null),pending=useRef(null),writing=useRef(false),live=useRef(false),loadGeneration=useRef(0),backupQueue=useRef(Promise.resolve(true)),[draftError,setDraftError]=useState(false);
// Serialize asynchronous encryption/writes so older snapshots cannot replace
// newer drafts. Never clear the current draft until pending writes settle.
function localBackup(state,rev){
 const task=backupQueue.current.then(()=>storeDraft(id,state,rev,cipher)).then(()=>true,()=>{
  if(live.current)setError(t("No se pudo guardar el respaldo local. Descárgalo antes de cerrar la app."));
  return false;
 });
 backupQueue.current=task;
 return task;
}
async function sync(){
 if(writing.current||!pending.current||!live.current)return;
 writing.current=true;setStatus("saving");
 try{
  while(pending.current&&live.current){
   const next=pending.current;pending.current=null;
   const base=revision.current;
   try{revision.current=await saveState(client,id,next,base,cipher)}
   catch(e){pending.current=pending.current||next;throw e}
   if(!live.current)return;
   if(pending.current)await localBackup(pending.current,revision.current);
   else{
    await backupQueue.current;
    if(!pending.current&&live.current)try{clearDraft(id)}catch{}
   }
  }
  if(live.current){setStatus("saved");setError("")}
 }catch(e){
  if(live.current){
   setStatus(e.code==="CONFLICT"?"conflict":"error");
   setError(t(e.message)||t("Error de sincronización."));
   if(pending.current)await localBackup(pending.current,revision.current);
  }
 }finally{writing.current=false}
}
async function load({discard=false}={}){
 const generation=++loadGeneration.current;
 const active=()=>live.current&&generation===loadGeneration.current;
 setStatus("loading");setError("");setDraftError(false);
 try{
  await backupQueue.current;
  let draft=discard?null:await readDraft(id,cipher);
  let row=await readState(client,id,cipher);
  if(!active())return;
  if(!row)row=await initializeState(client,id,{...seed(),onboarding:{version:1,status:"pending"}},cipher);
  if(!active())return;
  // Replace legacy remote plaintext without waiting for the first user edit.
  // A revision conflict is surfaced and the original draft remains untouched.
  if(!row.encrypted){
   const oldRevision=row.revision;
   const encryptedRevision=await saveState(client,id,row.state,oldRevision,cipher);
   if(!active())return;
   if(draft?.revision===oldRevision){
    // Same remote contents, changed only because of encryption.
    await storeDraft(id,draft.state,encryptedRevision,cipher);
    draft={...draft,revision:encryptedRevision};
   }
   row={...row,revision:encryptedRevision,encrypted:true};
  }
  if(!active())return;
  if(discard)clearDraft(id);
  revision.current=row.revision;const cleaned=clearLegacyStarterRatings(row.state);current.current=cleaned;setData(cleaned);
  setEpoch(e=>e+1);pending.current=null;
  if(draft){
   current.current=draft.state;setData(draft.state);pending.current=draft.state;
   if(draft.revision===row.revision)sync();
   else{setStatus("conflict");setError(t("Hay cambios locales sin sincronizar y una versión más nueva en la nube."))}
  }else setStatus("saved");
  if(!entryHandled.current){
   entryHandled.current=true;
   if(welcomeOnEntry&&current.current?.onboarding?.status!=="pending"&&!introNeeded(current.current)&&entryMotionAllowed())setWelcomeStage("arrive");
  }
 }catch(e){
  if(active()){setStatus("load-error");setDraftError(e.code==="DRAFT");setError(t(e.message)||t("No se pudo abrir la biblioteca."))}
 }
}
useEffect(()=>{live.current=true;load();void readPrivateReminders(client,id,cipher).catch(()=>{if(live.current)setReminderIssue(true)});return()=>{live.current=false;loadGeneration.current++}},[id,cipher]);
useEffect(()=>{purgeLegacyCalendarConnections()},[id]);
useEffect(()=>{setPalette(data?.onboarding?.palette||data?.palette||"luminous")},[data?.onboarding?.palette,data?.palette,setPalette]);
useEffect(()=>()=>setPalette("luminous"),[setPalette]);
useEffect(()=>{
 if(!welcomeStage)return;
 if(welcomeStage==="reveal"||welcomeStage==="arrive")window.scrollTo(0,0);
 const advance=()=>setWelcomeStage(welcomeStage==="gather"?"reveal":null);
 const timer=setTimeout(advance,welcomeStage==="gather"?500:2150);
 const media=window.matchMedia?.("(prefers-reduced-motion: reduce)");
 const reduce=()=>{if(media?.matches)setWelcomeStage(null)};
 media?.addEventListener?.("change",reduce);
 return()=>{clearTimeout(timer);media?.removeEventListener?.("change",reduce)};
},[welcomeStage]);
function completeOnboarding(profile,lifeContext,identity,habit){
 if(current.current?.onboarding?.status!=="pending")return;
 // The introduction was already watched (or skipped) before these questions, so it is not offered a second time.
 let next=beginIntroduction({...current.current,lifeContext,welcomeIntro:introOutcome.current||"skipped"},profile);
 if(habit){try{next=saveHabit(next,habitFromStarter(habit,language))}catch{}}
 if(entryMotionAllowed())setWelcomeStage("arrive");
 change(saveIdentityPrinciples(next,identity,{parent:lifeContext?.parent==="yes",partner:hasPartnerContext(lifeContext)}));
 if(profile.wellbeing?.enabled)void createWellbeingReminders(client,id,profile.wellbeing,language,cipher).catch(()=>{if(live.current)setReminderIssue(true)});
}
function completeRegistration(identity){if(!registrationNeeded(current.current))return;setRegisteredIdentity(identity);change({...current.current,registrationReady:true})}
function completeIntroBeforeSetup(outcome){introOutcome.current=outcome;setIntroSeen(true)}
function completeWelcome(outcome){if(!introNeeded(current.current))return;if(entryMotionAllowed())setWelcomeStage("arrive");change(finishIntroduction(current.current,outcome))}
function change(next){current.current=next;setData(next);pending.current=next;localBackup(next,revision.current);if(status!=="conflict")sync()}
async function signOut(){
 if(writing.current||pending.current){if(!confirm(t("Hay cambios pendientes. ¿Cerrar sesión? El borrador permanece en este navegador.")))return}
 // Wait for encrypted storage before forgetting the key; never silently lose
 // an unsynced change when the browser refused to preserve its draft.
 const backedUp=await backupQueue.current;
 if(!backedUp&&(writing.current||pending.current)){
  setStatus("error");setError(t("No se pudo guardar el respaldo local. Descárgalo antes de cerrar la app."));return;
 }
 try{await disconnectDevice(client,id)}catch{setError(t("No se pudo desconectar este dispositivo. Intenta nuevamente."));return}
 await forgetDeviceKey();
 const {error}=await client.auth.signOut({scope:"local"});if(error)setError(t(error.message))
}
if(!data||status==="loading"||status==="load-error")return <WorkspaceLoading error={status==="load-error"}><p role={status==="load-error"?"alert":"status"}>{status==="load-error"?error:t("Preparando tu espacio…")}</p>{status==="load-error"&&<div className="mt-4 flex gap-2"><Button onClick={()=>load()}>{t("Reintentar")}</Button>{draftError&&<Button variant="outline" onClick={()=>{try{const raw=localStorage.getItem("lectio-cloud-draft-v1:"+id);if(raw)download(JSON.parse(raw))}catch{}}}>{language==="es"?"Descargar respaldo local":"Download local backup"}</Button>}{draftError&&<Button variant="outline" onClick={()=>{if(confirm(t("¿Descartar el borrador local y cargar la versión remota? Descárgalo antes si quieres conservarlo.")))load({discard:true})}}>{t("Cargar nube")}</Button>}<Button variant="outline" onClick={signOut}>{t("Cerrar sesión")}</Button></div>}</WorkspaceLoading>;
const conflict=status==="conflict";
const issue=(error||conflict||status==="error")?<div role="alert" className="mb-4 border border-border bg-card p-3 text-sm"><p>{error||t("Sin sincronizar")}</p><div className="mt-2 flex flex-wrap gap-2">{(status==="error"||conflict)&&<Button size="sm" variant="outline" onClick={()=>download(current.current)}><Download/> {t("Descargar borrador")}</Button>}{status==="error"&&<Button size="sm" variant="outline" onClick={sync}>{t("Reintentar")}</Button>}{conflict&&<Button size="sm" variant="outline" onClick={()=>{if(confirm(t("¿Descartar el borrador local y cargar la versión remota? Descárgalo antes si quieres conservarlo.")))load({discard:true})}}>{t("Cargar nube")}</Button>}</div></div>:null;
// Permission is asked first, while the tap still counts; the reminder is saved even if it is refused.
const remind=async(title,at)=>{const push=await enableDevice(client,id,features?.vapidPublicKey).catch(()=>"off");await createHabitReminder(client,id,title,at,cipher);return push};
return <><div inert={Boolean(welcomeStage)}>{registrationNeeded(data)?<RegistrationIdentity client={client} user={user} onComplete={completeRegistration} onSignOut={signOut} issue={issue}/>:data.onboarding?.status==="pending"&&!introSeen&&welcomeStage!=="gather"?<WelcomeIntro client={client} user={user} preferredUsername={registeredIdentity?.username} preferredName={registeredIdentity?.fullName} gender={undefined} onFinish={completeIntroBeforeSetup} onSignOut={signOut} issue={issue}/>:introNeeded(data)?<WelcomeIntro client={client} user={user} preferredUsername={registeredIdentity?.username} preferredName={registeredIdentity?.fullName} gender={data.onboarding?.gender} onFinish={completeWelcome} onSignOut={signOut} issue={issue}/>:data.onboarding?.status==="pending"||welcomeStage==="gather"?<Onboarding onComplete={completeOnboarding} onSignOut={signOut} issue={issue}/>:<RemindContext.Provider value={remind}><Lectio key={epoch} cloudState={data} onCloudChange={change} client={client} userId={id} accessToken={accessToken} firstName={firstName(user.user_metadata?.full_name||user.user_metadata?.name||user.user_metadata?.first_name||registeredIdentity?.fullName)} onSignOut={signOut} syncIssue={<>{issue}{reminderIssue&&<p role="status" className="mb-3 text-sm">{language==="es"?"No se pudieron crear los avisos. Puedes reintentarlo en Configuraciones.":"Reminders could not be created. Retry in Settings."}</p>}</>} account={<AccountSettings client={client} user={user} features={features}/>} profile={<ReminderSettings cipher={cipher} client={client} user={user} vapidKey={features?.vapidPublicKey} wellbeing={data.wellbeing||data.onboarding?.wellbeing}/>}/></RemindContext.Provider>}</div>{welcomeStage&&<EntryHalo stage={welcomeStage}/>}</>}
export default function Account(props){
 useEffect(()=>{purgeLegacyCalendarConnections()},[]);
 const [accessToken,setAccessToken]=useState("");
 useEffect(()=>{props.client?.auth?.getSession().then(({data})=>setAccessToken(data?.session?.access_token||"")).catch(()=>{})},[props.client,props.user?.id]);
 const fallbackSignOut=()=>props.client?.auth?.signOut({scope:"local"});
 return <VaultGate key={props.user.id} client={props.client} user={props.user} onSignOut={fallbackSignOut}>{cipher=><AccountInner key={props.user.id} {...props} cipher={cipher} accessToken={accessToken}/>}</VaultGate>;
}

