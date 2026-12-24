"use client";
import {Feather} from "@/components/icons";
import {usePreferences} from "@/components/preferences";
import {PAPER_GUIDES,PAPER_NOTE} from "@/lib/paper-guide";

// A suggestion, closed by default: it never blocks or replaces the form next to it.
export function PaperGuide({kind}){
 const {language}=usePreferences(),s=pair=>pair[language==="es"?1:0],guide=PAPER_GUIDES[kind];
 return <details className="rounded-[2px] border border-border px-3 text-sm">
  <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium text-primary"><Feather size={16} className="shrink-0" aria-hidden="true"/>{s(["Try it on paper","Pruébalo en papel"])}</summary>
  <div className="grid gap-3 pb-3 leading-relaxed">
   <p><strong>{s(["What it is for: ","Para qué sirve: "])}</strong>{s(guide.purpose)}</p>
   <ol className="grid list-decimal gap-1 pl-5">{guide.steps.map(step=><li key={step[0]}>{s(step)}</li>)}</ol>
   <div><p className="font-medium">{s(["Not sure what to write? Start with:","¿No sabes qué escribir? Empieza con:"])}</p><ul className="mt-1 grid gap-1 font-serif text-base">{guide.starters.map(x=><li key={x[0]}>{s(x)}</li>)}</ul></div>
   <p>{s(guide.after)}</p>
   <p className="text-xs text-muted-foreground">{s(guide.evidence)} {s(PAPER_NOTE)}</p>
  </div>
 </details>
}
