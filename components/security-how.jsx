import {InfoTip} from "@/components/info-tip";
import {SECURITY_STEPS,SECURITY_LIMITS} from "@/lib/security-how";

export default function SecurityHow({s}){
 return <div className="security-how">
  <ol>{SECURITY_STEPS.map((step,i)=><li key={step.title[0]}><span className="how-number" aria-hidden="true">{i+1}</span><h3>{s(...step.title)}</h3><p>{s(...step.body)}</p><div className="security-tips">{step.tips.map(([term,text])=><InfoTip key={term[0]} term={s(...term)} text={s(...text)}/>)}</div></li>)}</ol>
  <div className="security-limits"><h3>{s("What it does not protect","Lo que no protege")}</h3><ul>{SECURITY_LIMITS.map(x=><li key={x[0]}>{s(...x)}</li>)}</ul></div>
 </div>
}
