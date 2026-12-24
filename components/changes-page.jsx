"use client";
import Changelog from "@/components/changelog";
import {usePreferences} from "@/components/preferences";
import {LaunchNav,LaunchFooter} from "@/components/launch-nav";

export default function ChangesPage(){
 const {language}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a;
 return <div id="top" className="launch-page landing-page"><a className="skip-link" href="#main-content">{s("Skip to main content","Saltar al contenido principal")}</a><LaunchNav localized kind="changes"/>
 <main id="main-content" tabIndex={-1} className="changes-page">
  <a href={"/"+language} className="landing-text-link">{s("← Back to Melior","← Volver a Melior")}</a>
  <Changelog s={s} language={language}/>
 </main>
 <LaunchFooter/></div>
}
