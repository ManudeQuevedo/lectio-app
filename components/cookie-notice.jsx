"use client";
import {useEffect,useRef,useState} from "react";
import {usePreferences} from "@/components/preferences";
import {Modal} from "@/components/ui/modal";
import {clearOptionalPreferences,readConsent,saveConsent,CONSENT_EVENT} from "@/lib/cookie-consent";

export default function CookieNotice(){
 const {language}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en;
 const [open,setOpen]=useState(false),[closing,setClosing]=useState(false),[settings,setSettings]=useState(false),[preferences,setPreferences]=useState(false);
 const clock=useRef(null),locked=useRef(false);
 useEffect(()=>{
  if(!readConsent()?.preferences)clearOptionalPreferences();
  setOpen(!readConsent());
  const reopen=()=>{clearTimeout(clock.current);locked.current=false;setClosing(false);setPreferences(Boolean(readConsent()?.preferences));setSettings(true)};
  const sync=e=>{if(e.key===null||e.key==="melior-cookie-choice-v2"){if(!readConsent()?.preferences)clearOptionalPreferences();clearTimeout(clock.current);locked.current=false;setClosing(false);setOpen(!readConsent())}};
  window.addEventListener("melior-cookie-settings",reopen);window.addEventListener("storage",sync);
  return()=>{clearTimeout(clock.current);window.removeEventListener("melior-cookie-settings",reopen);window.removeEventListener("storage",sync)};
 },[]);
 function accept(value){
  if(locked.current)return;locked.current=true;
  const consent=saveConsent(value);window.dispatchEvent(new CustomEvent(CONSENT_EVENT,{detail:consent}));
  setSettings(false);setClosing(true);
  const finish=()=>{setOpen(false);setClosing(false);locked.current=false};
  if(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)finish();
  else clock.current=setTimeout(finish,420);
 }
 function configure(){setPreferences(Boolean(readConsent()?.preferences));setSettings(true)}
 return <>
 {open&&<aside className="cookie-notice" data-closing={closing||undefined} inert={closing||settings} aria-label={s("Cookies and storage","Cookies y almacenamiento")}>
  <div><strong className="cookie-wide">{s("Your privacy matters.","Tu privacidad importa.")}</strong><p><span className="cookie-wide">{s("Choose what Melior remembers on this device. No advertising or personal reflection analytics.","Elige qué recuerda Melior en este dispositivo. Sin publicidad ni análisis de tus reflexiones.")}</span><span className="cookie-compact">{s("We use cookies, never for ads.","Usamos cookies, nunca para publicidad.")}</span> <a href="/privacy">{s("Privacy notice","Aviso de privacidad")}</a></p></div>
  <div className="cookie-actions"><button type="button" className="privacy-choice" onClick={()=>accept(false)}><span className="cookie-wide">{s("Accept necessary only","Aceptar solo las necesarias")}</span><span className="cookie-compact">{s("Necessary only","Solo necesarias")}</span></button><button type="button" className="privacy-choice" onClick={()=>accept(true)}>{s("Accept all","Aceptar todas")}</button><button type="button" className="cookie-config" onClick={configure}><span className="cookie-wide">{s("Settings","Configuración")}</span><span className="cookie-compact">{s("Settings","Configurar")}</span></button></div>
 </aside>}
 <Modal open={settings} title={s("Cookie preferences","Preferencias de cookies")} closeLabel={s("Close","Cerrar")} onClose={()=>setSettings(false)}>
  <div className="cookie-settings-content">
   <p>{s("You decide what is remembered in your browser. Your choice can be changed whenever you like.","Tú decides qué se recuerda en tu navegador. Puedes cambiar tu elección cuando quieras.")}</p>
   <section className="cookie-category"><div><h3>{s("Strictly necessary","Estrictamente necesarias")}</h3><span>{s("Always active","Siempre activas")}</span></div><p>{s("Keep your session secure, remember your language and theme, prevent abuse, and protect unsaved changes and offline access. They allow Melior to work; they are not used for advertising.","Mantienen tu sesión segura, recuerdan tu idioma y tema, previenen abusos y protegen cambios sin sincronizar y el acceso sin conexión. Permiten que Melior funcione; no se usan para publicidad.")}</p></section>
   <section className="cookie-category"><label><h3>{s("Optional device preferences","Preferencias opcionales del dispositivo")}</h3><input type="checkbox" role="switch" checked={preferences} onChange={e=>setPreferences(e.target.checked)} aria-label={s("Remember optional preferences","Recordar preferencias opcionales")}/></label><p>{s("Remember whether ambient music is enabled and your preferred sidebar and dashboard density on this device. If disabled, these controls still work during the current visit, but their settings are not saved.","Recuerdan si activaste la música ambiental y tu preferencia de barra lateral y densidad del dashboard. Si las desactivas, los controles siguen funcionando durante la visita, pero no guardamos sus ajustes.")}</p></section>
   <section className="cookie-category"><div><h3>{s("Analytics and advertising","Analítica y publicidad")}</h3><span>{s("Not used","No se utilizan")}</span></div><p>{s("Melior does not activate advertising trackers or send your journal, emotions or habits to third parties for analysis. Technical service logs may still be processed to operate and secure the service.","Melior no activa rastreadores publicitarios ni envía tu diario, emociones o hábitos a terceros para analizarlos. Los registros técnicos del servicio pueden procesarse para operar y proteger la plataforma.")}</p></section>
   <a className="underline text-sm" href="/privacy">{s("Read the privacy notice","Leer el aviso de privacidad")}</a>
   <div className="cookie-modal-actions"><button type="button" className="privacy-choice" onClick={()=>accept(false)}>{s("Accept necessary only","Aceptar solo las necesarias")}</button><button type="button" className="privacy-choice" onClick={()=>accept(true)}>{s("Accept all","Aceptar todas")}</button><button type="button" className="privacy-choice cookie-save" onClick={()=>accept(preferences)}>{s("Save my choice","Guardar mi elección")}</button></div>
  </div>
 </Modal></>
}
