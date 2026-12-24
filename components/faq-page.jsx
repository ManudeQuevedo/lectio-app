"use client";
import {useId,useState} from "react";
import {ChevronDown} from "@/components/icons";
import {usePreferences} from "@/components/preferences";
import {LaunchNav,LaunchFooter} from "@/components/launch-nav";
import {FAQ_TOPICS} from "@/lib/faq";
import {CONTACT} from "@/lib/legal-copy";

export default function FaqPage(){
 const {language}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a;
 const [expanded,setExpanded]=useState(null),base=useId();
 return <div id="top" className="launch-page landing-page legal-page"><a className="skip-link" href="#main-content">{s("Skip to main content","Saltar al contenido principal")}</a><LaunchNav localized kind="faq"/><main id="main-content" tabIndex={-1}><article className="legal-content">
  <a href={"/"+language} className="landing-text-link">{s("← Back to Melior","← Volver a Melior")}</a>
  <h1>{s("Frequently asked questions","Preguntas frecuentes")}</h1>
  <p className="legal-intro">{s("Account, price, security and your data.","Cuenta, precio, seguridad y tus datos.")}</p>
  {FAQ_TOPICS.map(topic=><section key={topic.id} id={topic.id} aria-labelledby={topic.id+"-title"}><h2 id={topic.id+"-title"}>{s(...topic.title)}</h2><div className="landing-faq">{topic.questions.map(([en,sp,answerEn,answerSp],index)=>{
   const key=topic.id+"-"+index,open=expanded===key,triggerId=base+"-question-"+key,panelId=base+"-answer-"+key;
   return <div className="landing-faq-item" key={en} data-open={open}>
    <h3 className="landing-faq-heading"><button id={triggerId} type="button" className="landing-faq-trigger" aria-expanded={open} aria-controls={panelId} onClick={()=>setExpanded(current=>current===key?null:key)}><span>{s(en,sp)}</span><ChevronDown size={18} aria-hidden="true"/></button></h3>
    <div id={panelId} className="landing-faq-panel" role="region" aria-labelledby={triggerId} aria-hidden={!open} inert={!open}><div className="landing-faq-answer"><p>{s(answerEn,answerSp)}</p></div></div>
   </div>
  })}</div></section>)}
  <a className="launch-secondary" href={"mailto:"+CONTACT}>{CONTACT}</a>
 </article></main><LaunchFooter/></div>
}
