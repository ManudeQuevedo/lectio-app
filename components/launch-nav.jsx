"use client";
import {Moon,Sun,Menu} from "lucide-react";
import {useState} from "react";
import {usePreferences} from "@/components/preferences";
export function LaunchNav({local=false,home=false}){
 const {language,theme,setLanguage,setTheme}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a;
 const [open,setOpen]=useState(false);
 const links=[["what",s("What","Qué")],["why",s("Why","Por qué")],["how",s("How","Cómo")]];
 return <header className="landing-fixed-nav"><div className="landing-nav-inner">
 <a className="landing-brand" href="/" aria-label="Melior"><span className="melior-vector melior-vector-full launch-logo"/></a>
 <nav className="landing-desktop-links" aria-label={s("Main navigation","Navegación principal")}>{links.map(([id,label])=><a key={id} href={(home?"":"/")+"#"+id}>{label}</a>)}</nav>
 <div className="landing-nav-actions">
 <button className="landing-menu-trigger" aria-label={s("Open navigation","Abrir navegación")} aria-expanded={open} aria-controls="landing-mobile-menu" onClick={()=>setOpen(v=>!v)}><Menu size={20}/></button>
 <button aria-label={s("Change language","Cambiar idioma")} onClick={()=>setLanguage(es?"en":"es")}>{language.toUpperCase()}</button>
 <button aria-label={s("Change theme","Cambiar tema")} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={19}/>:<Moon size={19}/>}</button>
 <a className="launch-secondary landing-signin" href="/?auth=signin">{local?s("Open app","Abrir app"):s("Sign in","Iniciar sesión")}</a></div>
 </div>
 {open&&<nav id="landing-mobile-menu" className="landing-mobile-menu" aria-label={s("Main navigation","Navegación principal")}>{links.map(([id,label])=><a key={id} onClick={()=>setOpen(false)} href={(home?"":"/")+"#"+id}>{label}</a>)}</nav>}
 </header>
}
export function LaunchFooter(){const {language}=usePreferences(),es=language==="es";return <footer className="launch-footer landing-footer">
 <div><span className="melior-vector melior-vector-full footer-melior" aria-hidden="true"/><p>{es?"El arte de convertirte.":"The art of becoming."}</p></div>
 <nav aria-label={es?"Información legal":"Legal information"}><a href="/terms">{es?"Términos y condiciones":"Terms & Conditions"}</a><a href="/privacy">{es?"Aviso de privacidad":"Privacy Notice"}</a></nav>
 <a className="noctra-credit" href="https://noctra.studio" target="_blank" rel="noopener noreferrer"><span>Developed by Noctra Studio</span><img src="/noctra-navbar-dark.svg" alt="Noctra Studio" width="135" height="36"/></a>
 </footer>}
