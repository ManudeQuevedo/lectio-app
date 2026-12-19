"use client";
import {useEffect,useState} from "react";
import {usePreferences} from "@/components/preferences";
export const COOKIE_KEY="melior-cookie-choice-v1";
export default function CookieNotice(){
 const {language}=usePreferences(),es=language==="es",[open,setOpen]=useState(false);
 useEffect(()=>{try{setOpen(localStorage.getItem(COOKIE_KEY)!=="essential")}catch{setOpen(true)}const reopen=()=>setOpen(true);window.addEventListener("melior-cookie-settings",reopen);return()=>window.removeEventListener("melior-cookie-settings",reopen)},[]);
 function accept(){try{localStorage.setItem(COOKIE_KEY,"essential")}catch{}setOpen(false)}
 if(!open)return null;
 return <aside className="cookie-notice" aria-label={es?"Cookies y almacenamiento":"Cookies & storage"}><div><strong>{es?"Tu privacidad importa.":"Your privacy matters."}</strong><p>{es?"Usamos almacenamiento necesario para tu sesión y preferencias.":"We use essential storage for your session and preferences."} <a href="/privacy">{es?"Más información":"Learn more"}</a></p></div><button type="button" onClick={accept}>{es?"Entendido":"Got it"}</button></aside>
}
