"use client";
import {useState} from "react";
import {BookOpen,Target,RefreshCw,Brain,Heart,TrendingUp} from "lucide-react";
import {Card} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {usePreferences} from "@/components/preferences";
import {dashboardMetrics,dashboardProgress} from "@/lib/dashboard-progress";

const metrics={
 reading:[BookOpen,"Reading","Lectura","pages","páginas","bg-sky-500/75"],
 habits:[Target,"Habits","Hábitos","completed","completados","bg-emerald-500/75"],
 setbacks:[RefreshCw,"Setbacks","Fallas","reported","registradas","bg-amber-500/75"],
 learning:[Brain,"Learning","Aprendizaje","entries & reviews","entradas y repasos","bg-teal-500/75"],
 gratitude:[Heart,"Gratitude","Gratitud","days","días","bg-rose-400/75"],
 returns:[TrendingUp,"Recovery","Regreso","returns","regresos","bg-cyan-500/75"],
};
export function DashboardProgress({state,date,className=""}){
 const {language}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en;
 const [period,setPeriod]=useState(7),[metric,setMetric]=useState("reading");
 const data=dashboardProgress(state,date,period),[Icon,en,sp,unitEn,unitEs]=metrics[metric];
 const format=new Intl.NumberFormat(es?"es-MX":"en-US");
 const fmtDate=new Intl.DateTimeFormat(es?"es-MX":"en-US",{day:"numeric",month:"short",timeZone:"UTC"});
 const short=d=>fmtDate.format(new Date(d+"T12:00:00Z"));
 const range=b=>b.start===b.end?short(b.start):short(b.start)+" – "+short(b.end);
 const max=Math.max(1,...data.buckets.map(b=>b[metric]));
 const delta=data.delta[metric],signed=n=>(n>0?"+":"")+format.format(n);
 // A metric with nothing recorded now or in the prior period has no trend to report; showing "0 vs prior" reads as a verdict.
 const quiet=k=>data.total[k]===0&&data.previous[k]===0,allQuiet=dashboardMetrics.every(quiet),noData=quiet(metric);
 return <Card className={"min-w-0 grid gap-4 p-4 sm:p-6 "+className}>
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="editorial-title text-2xl">{s("Your progress","Tu progreso")}</h2><p className="text-xs text-muted-foreground">{short(data.start)} – {short(data.end)}</p></div><div className="flex gap-1 rounded-lg border border-border p-1" role="group" aria-label={s("Time range","Periodo")}>{[[7,"Week","Semana"],[30,"Month","Mes"],[180,"6 months","6 meses"]].map(([n,a,b])=><Button key={n} size="sm" variant={period===n?"secondary":"ghost"} aria-pressed={period===n} onClick={()=>setPeriod(n)}>{s(a,b)}</Button>)}</div></div>
  {allQuiet&&<p className="text-sm leading-relaxed text-muted-foreground">{s("Nothing recorded in this period yet. That is information, not a verdict: one small entry is enough to begin.","Aún no hay registros en este periodo. Es información, no un veredicto: basta una entrada pequeña para empezar.")}</p>}
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6" role="group" aria-label={s("Metrics","Indicadores")}>{dashboardMetrics.map(k=>{const [Metric,a,b]=metrics[k];return <button key={k} data-metric={k} type="button" aria-pressed={metric===k} onClick={()=>setMetric(k)} className={"dashboard-metric min-w-0 rounded-xl border p-3 text-start transition-colors hover:bg-muted/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary "+(metric===k?"border-primary bg-muted/60":"border-border")}><span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Metric size={15} className="shrink-0"/><span>{s(a,b)}</span></span><span className="mt-2 block text-2xl font-semibold tabular-nums">{format.format(data.total[k])}</span><span className="block text-xs text-muted-foreground tabular-nums">{quiet(k)?"\u00a0":signed(data.delta[k])+" "+s("vs prior","vs anterior")}</span></button>})}</div>
  <div className="flex flex-wrap justify-between items-end gap-2"><div data-metric={metric} className="dashboard-metric-label flex gap-2 items-center"><Icon size={18}/><span className="font-semibold">{s(en,sp)}</span><span className="text-xs text-muted-foreground">{s(unitEn,unitEs)}</span></div>{!noData&&<p className="text-xs text-muted-foreground">{s("Previous period","Periodo anterior")}: {format.format(data.previous[metric])} · {s("Change","Cambio")}: {signed(delta)}</p>}</div>
  <div role="group" aria-label={s("Activity chart","Gráfica de actividad")} className="grid gap-1 sm:gap-3" style={{gridTemplateColumns:"repeat("+data.buckets.length+", minmax(0, 1fr))"}}>{data.buckets.map(b=><div key={b.start} className="min-w-0 grid gap-1 text-center" title={range(b)+": "+b[metric]+" "+s(unitEn,unitEs)}><div className="h-28 sm:h-36 flex flex-col justify-end items-center gap-1 border-b border-border"><span className="text-xs tabular-nums">{format.format(b[metric])}</span><div data-metric={metric} className="dashboard-chart-bar w-3/4 max-w-14 rounded-t-md" style={{height:b[metric]?Math.max(3,Math.round(b[metric]/max*78))+"%":"2px"}}/></div><span className="text-[10px] leading-tight text-muted-foreground whitespace-normal">{short(b.start)}</span>{b.start!==b.end&&<span className="text-[10px] leading-tight text-muted-foreground">{short(b.end)}</span>}</div>)}</div>
  <p className="text-xs leading-relaxed text-muted-foreground">{metric==="setbacks"?s("Only explicitly recorded setbacks. Rest and unlogged days are not counted as failures.","Solo fallas registradas explícitamente. El descanso y los días sin registro no cuentan como fallas."):metric==="learning"?s("Book reflections, other learning captures and completed reviews.","Reflexiones de libros, otros aprendizajes y repasos realizados."):metric==="returns"?s("Recorded returns to a habit after a setback.","Regresos registrados a un hábito después de una falla."):s("Counts reflect your records, not your worth. Changes compare equally long periods.","Los números reflejan tus registros, no tu valor. Los cambios comparan periodos de igual duración.")}</p>
 </Card>
}
