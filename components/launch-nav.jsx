"use client";
import {Moon,Sun,ArrowUpRight} from "lucide-react";
import {useEffect,useId,useRef,useState} from "react";
import {usePreferences} from "@/components/preferences";
export function LaunchNav({local=false,home=false}){
 const {language,theme,setLanguage,setTheme}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a;
 const [open,setOpen]=useState(false),headerRef=useRef(null),triggerRef=useRef(null),menuId=useId();
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{if(!headerRef.current?.contains(e.target))setOpen(false)};
  const escape=e=>{if(e.key==="Escape"){setOpen(false);triggerRef.current?.focus()}};
  const wide=window.matchMedia("(min-width:901px)"),resize=()=>{if(wide.matches)setOpen(false)};
  document.addEventListener("pointerdown",outside);
  document.addEventListener("keydown",escape);
  wide.addEventListener("change",resize);
  return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);wide.removeEventListener("change",resize)};
 },[open]);
 const links=[["what",s("What","Qué")],["why",s("Why","Por qué")],["how",s("How","Cómo")]];
 return <header ref={headerRef} className="landing-fixed-nav" data-menu-open={open}><div className="landing-nav-inner">
 <a className="landing-brand" href="/" aria-label="Melior"><span className="melior-vector melior-vector-full launch-logo"/></a>
 <nav className="landing-desktop-links" aria-label={s("Main navigation","Navegación principal")}>{links.map(([id,label])=><a key={id} href={(home?"":"/")+"#"+id}>{label}</a>)}</nav>
 <div className="landing-nav-actions">
 <button ref={triggerRef} type="button" className="landing-menu-trigger" aria-label={open?s("Close navigation","Cerrar navegación"):s("Open navigation","Abrir navegación")} aria-expanded={open} aria-controls={menuId} onClick={()=>setOpen(v=>!v)}><span className="landing-menu-glyph" aria-hidden="true"><i/><i/></span></button>
 <button type="button" aria-label={s("Change language","Cambiar idioma")} onClick={()=>setLanguage(es?"en":"es")}>{language.toUpperCase()}</button>
 <button type="button" aria-label={s("Change theme","Cambiar tema")} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={19}/>:<Moon size={19}/>}</button>
 <a className="launch-secondary landing-signin" href="/?auth=signin">{local?s("Open app","Abrir app"):s("Sign in","Iniciar sesión")}</a></div>
 </div>
 <nav id={menuId} className="landing-mobile-menu" data-open={open} inert={!open} aria-hidden={!open} aria-label={s("Main navigation","Navegación principal")}><div className="landing-menu-content">{links.map(([id,label])=><a key={id} onClick={()=>setOpen(false)} href={(home?"":"/")+"#"+id}><span>{label}</span><ArrowUpRight size={19} aria-hidden="true"/></a>)}</div></nav>
 </header>
}
export function LaunchFooter(){const {language}=usePreferences(),es=language==="es";return <footer className="launch-footer landing-footer">
 <div><span className="melior-vector melior-vector-full footer-melior" aria-hidden="true"/><p>{es?"El arte de convertirte.":"The art of becoming."}</p></div>
 <nav aria-label={es?"Información legal":"Legal information"}><a href="/terms">{es?"Términos y condiciones":"Terms & Conditions"}</a><a href="/privacy">{es?"Aviso de privacidad":"Privacy Notice"}</a></nav>
 <a className="noctra-credit" href="https://noctra.studio" target="_blank" rel="noopener noreferrer"><span>Developed by Noctra Studio</span><img src="/noctra-navbar-dark.svg" alt="Noctra Studio" width="135" height="36"/></a>
 </footer>}
