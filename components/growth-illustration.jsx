"use client";
import {useId} from "react";
import {usePreferences} from "@/components/preferences";
const series=[
 {name:["Habits","Hábitos"],color:"#087969",dash:undefined,values:[19,28,24,43,39,45,42,61,53,68,64,82]},
 {name:["Goals","Metas"],color:"#956515",dash:"9 3",values:[10,19,15,26,34,29,48,42,55,49,62,73]},
 {name:["Knowledge","Conocimiento"],color:"#2365a9",dash:"2 4",values:[5,14,23,19,32,39,33,47,55,51,69,77]},
 {name:["Setbacks","Fallas"],color:"#a54f43",dash:"6 3 1 3",values:[49,39,53,31,41,27,42,22,32,17,26,14]}
];
const x=i=>49+i*43.5,y=v=>249-v*2.07,points=values=>values.map((v,i)=>x(i)+","+y(v)).join(" ");
export default function GrowthIllustration(){
 const {language}=usePreferences(),es=language==="es",id=useId().replace(/:/g,"");
 return <figure className="growth-illustration">
 <div className="growth-illustration-head"><div><p>{es?"Evolución personal":"Personal growth"}</p><h2>{es?"El progreso no es lineal.":"Progress isn't linear."}</h2></div><span className="growth-period">{es?"12 semanas":"12 weeks"}</span></div>
 <div className="growth-chart-wrap"><svg viewBox="0 0 560 286" role="img" aria-labelledby={id+"title "+id+"desc"}><title id={id+"title"}>{es?"Ejemplo de evolución en doce semanas":"Illustrative twelve-week growth"}</title><desc id={id+"desc"}>{es?"Hábitos, metas y conocimiento suben en conjunto con altibajos; las fallas fluctúan y disminuyen en promedio. No son datos reales.":"Habits, goals and knowledge trend upward with setbacks; setbacks fluctuate and trend downward. Illustrative, not actual user data."}</desc>
 <defs><linearGradient id={id+"area"} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#58bca3" stopOpacity=".27"/><stop offset="1" stopColor="#58bca3" stopOpacity="0"/></linearGradient><clipPath id={id+"reveal"}><rect className="growth-reveal" x="44" y="0" width="490" height="254"/></clipPath></defs>
 {[0,25,50,75,100].map(v=><g key={v}><line x1="49" y1={y(v)} x2="529" y2={y(v)} stroke="currentColor" opacity=".12" strokeDasharray="4 5"/><text x="36" y={y(v)+4} fontSize="11" textAnchor="end" fill="currentColor" opacity=".72">{v}</text></g>)}
 <g clipPath={"url(#"+id+"reveal)"}>
 <polygon points={"49,249 "+points(series[0].values)+" 527.5,249"} fill={"url(#"+id+"area)"}/>
 {series.map(({name,color,values,dash},i)=><g key={name[0]} data-growth-series={i} style={{"--series":color}}><polyline points={points(values)} fill="none" stroke="var(--series)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash}/>{values.map((v,j)=><circle key={j} cx={x(j)} cy={y(v)} r={j===11?4.5:2.1} fill="var(--series)" className="growth-point"/>)}</g>)}
 </g>
 {[[0,1],[3,4],[7,8],[11,12]].map(([i,v])=><text key={v} x={x(i)} y="272" fontSize="12" textAnchor="middle" fill="currentColor" opacity=".8">{es?"S":"W"}{v}</text>)}
 </svg></div>
 <div className="growth-legend">{series.map(({name,color,dash},i)=><span key={name[0]} data-growth-series={i} style={{"--series":color}}><svg aria-hidden="true" width="23" height="10" viewBox="0 0 23 10"><path d="M1 5H22" stroke="var(--series)" strokeWidth="3" strokeLinecap="round" strokeDasharray={dash}/></svg>{name[es?1:0]}</span>)}</div>
 <details className="growth-data"><summary>{es?"Ver datos de la gráfica":"View chart data"}</summary><div className="growth-data-scroll" tabIndex={0} role="region" aria-label={es?"Tabla de evolución":"Growth data table"}><table><caption>{es?"Índice relativo por semana (ejemplo)":"Relative index by week (example)"}</caption><thead><tr><th scope="col">{es?"Semana":"Week"}</th>{series.map(({name})=><th scope="col" key={name[0]}>{name[es?1:0]}</th>)}</tr></thead><tbody>{series[0].values.map((_,i)=><tr key={i}><th scope="row">{i+1}</th>{series.map(({name,values})=><td key={name[0]}>{values[i]}</td>)}</tr>)}</tbody></table></div></details>
 <figcaption>{es?"Ejemplo ilustrativo · índice relativo, no datos de usuarios.":"Illustrative example · relative index, not user data."}</figcaption>
 </figure>
}
