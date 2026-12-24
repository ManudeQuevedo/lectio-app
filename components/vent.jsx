"use client";
import {useState} from "react";
import {Card} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Textarea} from "@/components/ui/input";
import {PaperGuide} from "@/components/paper-guide";
import {usePreferences} from "@/components/preferences";
import {HELP_LINES} from "@/lib/help-lines";
import {CARE_THERAPY} from "@/lib/care";
import {VENT_MAX,ventsOf,acceptVents,saveVent,deleteVent} from "@/lib/vents";

export function VentSpace({state,onChange,date}){
 const {language}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en;
 const [text,setText]=useState(""),{consent,entries}=ventsOf(state);
 return <div className="mx-auto grid w-full max-w-2xl gap-4">
  <Card className="grid gap-4 p-5 sm:p-6">
   <h2 className="editorial-title text-2xl">{s("Let it out","Desahógate")}</h2>
   <p className="text-sm leading-relaxed text-muted-foreground">{s("Write whatever you need: a craving, a relapse, anger, anything. No one here judges it, scores it or counts days.","Escribe lo que necesites: unas ganas fuertes, una recaída, coraje, lo que sea. Aquí nadie lo juzga, lo califica ni cuenta días.")}</p>
   <p className="text-sm leading-relaxed"><strong>{s("This does not replace a psychologist or psychiatrist.","Esto no sustituye a un psicólogo ni a un psiquiatra.")}</strong> {s("Stopping alcohol or sedatives suddenly can be dangerous: talk to a doctor first.","Dejar de golpe el alcohol o los tranquilizantes puede ser peligroso: habla antes con un médico.")}</p>
   <p className="text-sm leading-relaxed text-muted-foreground">{s(...CARE_THERAPY)}</p>
   <PaperGuide kind="release"/>
   {consent?<form className="grid gap-3" onSubmit={e=>{e.preventDefault();if(!text.trim())return;onChange(saveVent(state,text,date),s("Saved","Guardado"));setText("")}}>
    <Textarea aria-label={s("What you want to let out","Lo que quieres sacar")} rows={7} maxLength={VENT_MAX} value={text} onChange={e=>setText(e.target.value)} placeholder={s("Start anywhere…","Empieza por donde sea…")}/>
    <Button type="submit" size="lg" disabled={!text.trim()}>{s("Save and let go","Guardar y soltar")}</Button>
   </form>:<div className="grid gap-3 border-t border-border pt-3">
    <p className="text-sm leading-relaxed">{s("What you write may reveal health information, including substance use. It is saved encrypted in your vault, and you can delete it. A backup file you export is not encrypted.","Lo que escribas puede revelar información de salud, incluido el consumo de sustancias. Se guarda cifrado en tu bóveda y puedes borrarlo. Un respaldo que tú exportes no va cifrado.")} <a className="underline" href={"/"+language+"/privacy"} target="_blank" rel="noopener noreferrer">{s("Privacy notice","Aviso de privacidad")}</a></p>
    <Button size="lg" onClick={()=>onChange(acceptVents(state,date))}>{s("I agree to save it","Acepto que se guarde")}</Button>
   </div>}
   <details><summary className="cursor-pointer py-2 text-sm font-medium text-primary">{s("I need help now","Necesito ayuda ahora")}</summary>
    <div className="mt-2 grid gap-4 sm:grid-cols-3">{HELP_LINES.map(c=><div key={c.country[0]}><h3 className="text-sm font-semibold">{s(...c.country)}</h3><ul className="text-xs">{c.lines.map(l=><li key={l.name[0]} className="grid py-1"><span className="text-muted-foreground">{s(...l.name)}</span><a className="text-base font-semibold text-primary underline" href={l.href} {...(l.href.startsWith("https")?{target:"_blank",rel:"noopener noreferrer"}:{})}>{l.label}</a></li>)}</ul></div>)}</div>
   </details>
  </Card>
  {entries.length>0&&<details className="intent-more"><summary>{s("What I have written","Lo que he escrito")} · {entries.length}</summary>
   <div className="mt-3 grid gap-3">{[...entries].reverse().map(x=><Card key={x.id} className="grid gap-2 p-4"><p className="text-xs text-muted-foreground">{x.date}</p><p className="whitespace-pre-wrap break-words text-sm">{x.text}</p><Button size="sm" variant="ghost" className="justify-self-start" onClick={()=>{if(confirm(s("Delete this entry for good?","¿Borrar esta entrada para siempre?")))onChange(deleteVent(state,x.id),s("Deleted","Borrado"))}}>{s("Delete","Borrar")}</Button></Card>)}</div>
  </details>}
 </div>
}
