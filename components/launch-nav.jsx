"use client";
import AmbientToggle from "@/components/ambient-audio";
import {Moon,Sun,ArrowUpRight,ArrowUp,HeartHandshake} from "@/components/icons";
import {Modal} from "@/components/ui/modal";
import {useEffect,useId,useRef,useState} from "react";
import {usePreferences} from "@/components/preferences";
import {HELP_LINES} from "@/lib/help-lines";
import {CARE_LIMIT,CARE_THERAPY} from "@/lib/care";
export function LaunchNav({local=false,home=false,localized=false,kind="home"}){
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
 const base="/"+language,other="/"+(es?"en":"es"),otherPage=other+(kind==="home"?"":"/"+kind);
 // A real link for crawlers and new tabs; a plain click only swaps the text.
 const switchInPlace=e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();setLanguage(es?"en":"es")};
 const links=[["how",s("How","Cómo")],["what",s("Why","Por qué")],["manifesto",s("Manifesto","Manifiesto")]],to=id=>id==="manifesto"?base+"/manifesto":(home?"":base)+"#"+id;
 return <header ref={headerRef} className="landing-fixed-nav" data-menu-open={open} data-home={home||undefined}><div className="landing-nav-inner">
 <a className="landing-brand" href={base} aria-label="Melior"><span className="melior-vector melior-vector-full launch-logo"/></a>
 <nav className="landing-desktop-links" aria-label={s("Main navigation","Navegación principal")}>{links.map(([id,label])=><a key={id} href={to(id)}>{label}</a>)}</nav>
 <div className="landing-nav-actions">
 <button ref={triggerRef} type="button" className="landing-menu-trigger" aria-label={open?s("Close navigation","Cerrar navegación"):s("Open navigation","Abrir navegación")} aria-expanded={open} aria-controls={menuId} onClick={()=>setOpen(v=>!v)}><span className="landing-menu-glyph" aria-hidden="true"><i/><i/></span></button>
 {home||localized?<a className="landing-language" onClick={switchInPlace} href={otherPage} hrefLang={es?"en":"es"} aria-label={s("EN, English selected. Switch to Spanish","ES, español activo. Cambiar a inglés")}>{language.toUpperCase()}</a>:<button type="button" aria-label={s("English selected. Switch to Spanish","Español activo. Cambiar a inglés")} onClick={()=>setLanguage(es?"en":"es")}>{language.toUpperCase()}</button>}
 {home&&<AmbientToggle className="landing-ambient-desktop"/>}<button type="button" aria-label={s("Change theme","Cambiar tema")} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={19} aria-hidden="true"/>:<Moon size={19} aria-hidden="true"/>}</button>
 <a className="launch-secondary landing-signin" href="/?auth=signin">{local?s("Open app","Abrir app"):s("Sign in","Iniciar sesión")}</a></div>
 </div>
 <nav id={menuId} className="landing-mobile-menu" data-open={open} inert={!open} aria-hidden={!open} aria-label={s("Main navigation","Navegación principal")}><div className="landing-menu-content">{links.map(([id,label])=><a key={id} onClick={()=>{setOpen(false);if(home&&id!=="manifesto")requestAnimationFrame(()=>document.getElementById(id)?.focus({preventScroll:true}))}} href={to(id)}><span>{label}</span><ArrowUpRight size={19} aria-hidden="true"/></a>)}{home&&<AmbientToggle className="landing-ambient-mobile" label/>}</div></nav>
 </header>
}
export function LaunchFooter({home=false,local=false}){
 const {language}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en;
 const base="/"+language;
 const [help,setHelp]=useState(false);
 useEffect(()=>{const open=()=>{if(window.location.hash==="#help")setHelp(true)},click=e=>{if(e.target.closest?.('a[href="#help"]')){e.preventDefault();setHelp(true)}};open();document.addEventListener("click",click);window.addEventListener("hashchange",open);return()=>{document.removeEventListener("click",click);window.removeEventListener("hashchange",open)}},[]);
 const sections=[["how",s("How it works","Cómo funciona")],["what",s("Why it is different","Por qué es distinta")],["security",s("Privacy & security","Privacidad y seguridad")]];
 return <footer className="launch-footer landing-footer editorial-footer">
  <div className="editorial-footer-main">
   <div className="editorial-footer-brand">
    <a href={home?"#top":base} aria-label={s("Melior home","Inicio de Melior")} className="editorial-footer-logo"><span className="melior-vector melior-vector-full footer-melior" aria-hidden="true"/></a>
    <p className="editorial-footer-motto">{s("The art of becoming.","El arte de convertirte.")}</p>
    <a href="mailto:support@melior.live" className="editorial-footer-contact">{s("Get in touch","Contáctanos")} <ArrowUpRight size={15} aria-hidden="true"/></a>
    <button id="help" type="button" className="editorial-footer-help" aria-haspopup="dialog" onClick={()=>setHelp(true)}><HeartHandshake size={18} aria-hidden="true"/>{s("Free help, right now","Ayuda gratuita, ahora mismo")}</button>
   </div>
   <nav className="editorial-footer-group" aria-label={s("Discover Melior","Conoce Melior")}>
    <h2>{s("Explore","Explora")}</h2>
    {sections.map(([id,label])=><a key={id} href={(home?"":base)+"#"+id}>{label}</a>)}
    <a href={base+"/manifesto"}>{s("Our manifesto","Nuestro manifiesto")}</a>
    <a href={base+"/professionals"}>{s("For psychologists and psychiatrists","Para psicólogos y psiquiatras")}</a>
    <a href={base+"/changes"}>{s("What has improved","Qué ha mejorado")}</a>
   </nav>
   <nav className="editorial-footer-group" aria-label={s("Account","Cuenta")}>
    <h2>{s("Account","Cuenta")}</h2>
    <a href="/?auth=signin">{local?s("Open app","Abrir app"):s("Sign in","Iniciar sesión")}</a>
    <a href="/beta">{s("Request beta access","Solicitar acceso a beta")}</a>
   </nav>
   <nav className="editorial-footer-group" aria-label={s("Legal information","Información legal")}>
    <h2>{s("Legal","Legal")}</h2>
    <a href={base+"/terms"}>{s("Terms & Conditions","Términos y condiciones")}</a>
    <a href={base+"/privacy"}>{s("Privacy Notice","Aviso de privacidad")}</a>
    <a href={base+"/faq"}>{s("Frequently asked questions","Preguntas frecuentes")}</a><button className="text-left" onClick={()=>window.dispatchEvent(new Event("melior-cookie-settings"))}>{s("Cookie preferences","Preferencias de cookies")}</button>
   </nav>
  </div>
  <div className="editorial-footer-colophon">
   <p className="editorial-footer-copyright">© Melior {new Date().getFullYear()} · {s("All rights reserved","Todos los derechos reservados")}</p>
   <a className="noctra-credit" href="https://noctra.studio" target="_blank" rel="noopener noreferrer"><span>{s("A project of","Un proyecto de")}</span><img src="/noctra-navbar-dark.svg" alt="Noctra Studio" width="118" height="31"/></a>
   <a className="editorial-footer-top" href="#top"><span>{s("Back to top","Volver arriba")}</span><span className="editorial-footer-arrow"><ArrowUp size={17} aria-hidden="true"/></span></a>
  </div>
  <Modal open={help} title={s("Free help, right now","Ayuda gratuita, ahora mismo")} onClose={()=>setHelp(false)} closeLabel={s("Close","Cerrar")}><div className="footer-help">
   <p>{s("If you or someone near you is in danger, call 911. Melior is not an emergency service.","Si tú o alguien cerca está en peligro, llama al 911. Melior no es un servicio de emergencia.")}</p>
   <p><strong>{s(...CARE_LIMIT)}</strong> {s(...CARE_THERAPY)}</p>
   <div className="footer-help-grid">{HELP_LINES.map(c=><div key={c.country[0]}><h3>{s(...c.country)}</h3><ul>{c.lines.map(l=><li key={l.name[0]}><span>{s(...l.name)}</span><a href={l.href} {...(l.href.startsWith("https")?{target:"_blank",rel:"noopener noreferrer"}:{})}>{l.label}</a></li>)}</ul></div>)}</div>
  </div></Modal>
 </footer>
}
