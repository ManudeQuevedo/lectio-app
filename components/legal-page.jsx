"use client";
import {usePreferences} from "@/components/preferences";
import {LaunchNav,LaunchFooter} from "@/components/launch-nav";
import {legal,LEGAL_VERSION,CONTACT} from "@/lib/legal-copy";
export default function LegalPage({kind}){const {language}=usePreferences(),es=language==="es",copy=legal[kind][es?"es":"en"];return <main id="top" className="launch-page landing-page legal-page"><LaunchNav/><article className="legal-content"><a href="/" className="landing-text-link">{es?"← Volver a Melior":"← Back to Melior"}</a><h1>{copy.title}</h1><p className="legal-date">{es?"Última actualización":"Last updated"}: {LEGAL_VERSION}</p><p className="legal-intro">{copy.intro}</p>{copy.sections.map(([h,p])=><section key={h}><h2>{h}</h2><p>{p}</p></section>)}<a className="launch-secondary" href={"mailto:"+CONTACT}>{CONTACT}</a></article><LaunchFooter/></main>}
