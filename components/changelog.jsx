import FeedbackWidget from "@/components/feedback-widget";
import {CHANGELOG,PLATFORM_LABELS,STATUS} from "@/lib/changelog";

export default function Changelog({s,language}){
 const format=new Intl.DateTimeFormat(language==="es"?"es-MX":"en-US",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 const day=({items})=><ul className="changelog-items">{items.map(([platform,name,does])=><li key={name[0]}>
  <div className="changelog-meta"><span className="changelog-tag" data-platform={platform}>{s(...PLATFORM_LABELS[platform])}</span><span className="changelog-status">{s(...STATUS[platform])}</span></div>
  <h3>{s(...name)}</h3><p>{s(...does)}</p></li>)}</ul>;
 return <section id="changes" tabIndex={-1} className="launch-section landing-section landing-changes" aria-labelledby="changes-title">
  <div className="landing-section-intro"><h1 id="changes-title">{s("What has improved","Qué ha mejorado")}</h1><p>{s("What each improvement does, where it is and its status. The iPhone app is still in development.","Qué hace cada mejora, dónde está y en qué estatus. La app para iPhone sigue en desarrollo.")}</p></div>
  {CHANGELOG.map((entry,index)=><details key={entry.date} className="changelog-day" open={index===0}><summary><time dateTime={entry.date}>{format.format(new Date(entry.date))}</time>{index===0&&<span className="changelog-current">{s("Current","Actual")}</span>}</summary>{day(entry)}</details>)}
  <div className="changelog-android"><div><h3>{s("Android","Android")} <span className="changelog-tag">{s("Planned","Planeada")}</span></h3><p>{s("Would you use Melior on Android? Tell me what you would need from it.","¿Usarías Melior en Android? Cuéntame qué necesitarías.")}</p></div>
  <button type="button" className="launch-secondary" onClick={()=>window.dispatchEvent(new CustomEvent("melior-suggest",{detail:s("I'd like a Melior app for Android. I would use it for: ","Me gustaría una app de Melior para Android. La usaría para: ")}))}>{s("Suggest the Android app","Sugerir la app para Android")}</button></div>
  <FeedbackWidget floating={false}/>
 </section>
}
