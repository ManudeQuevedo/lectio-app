"use client";
import {useState} from "react";
import {Search,Plus,ArrowLeft,BookOpen,Trash2} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {Modal} from "@/components/ui/modal";
import {Input,Select,Textarea} from "@/components/ui/input";
import {usePreferences} from "@/components/preferences";
import {MUSCLES} from "@/lib/muscles";
import {catalogResults,EQUIPMENT,validCustomExercises} from "@/lib/exercise-catalog";
import {POSES} from "@/lib/exercise-poses";

function Pose({points,support,equipment,pose,title}){
 const [h,s,p,e,w,k,f,k2,f2,e2,w2]=points;
 const path=(...pts)=>pts.map(x=>x.join(",")).join(" ");
 return <svg viewBox="0 0 200 148" role="img" aria-label={title} className="exercise-pose">
  <path d="M12 134H188" stroke="#82b2c4" opacity=".45"/>
  {support==="wall"&&<path d="M159 8V134 M165 8V134" stroke="#82b2c4" strokeWidth="2"/>}
  {support==="chair"&&<path d="M69 84H131V134 M69 84V134" stroke="#82b2c4" strokeWidth="3" fill="none"/>}
  {support==="chair-side"&&<path d="M38 53V134 M38 90H87V134" stroke="#82b2c4" strokeWidth="3" fill="none"/>}
  {support==="bench"&&<path d="M16 96H45V134 M16 96V134" stroke="#82b2c4" strokeWidth="3" fill="none"/>}
  {support==="rail"&&<path d="M42 60H12V134 M42 60V134" stroke="#82b2c4" strokeWidth="3" fill="none"/>}
  <g stroke="#82b2c4" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity=".65">{k2&&<polyline points={path(p,k2,f2)}/ >}{e2&&<polyline points={path(s,e2,w2)}/>}</g>
  <g stroke="#a5f1da" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none"><polyline points={path(s,p,k,f)}/><polyline points={path(s,e,w)}/><path d={`M${f.join(" ")} l10 0`}/></g>
  <circle cx={h[0]} cy={h[1]} r="11" fill="#296477" stroke="#a5f1da" strokeWidth="2"/>
  {[s,p,e,w,k,f].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="3" fill="#103346" stroke="#c6fff1"/>)}
  {equipment==="weights"&&[w,...(w2?[w2]:[])].map(([x,y],i)=><g key={i} stroke="#f5cc85" strokeWidth="4" strokeLinecap="round"><path d={`M${x-11} ${y}h22 M${x-8} ${y-5}v10 M${x+8} ${y-5}v10`}/></g>)}
  {equipment==="band"&&<path d={pose==="band-row"?`M${w.join(" ")} L${f.join(" ")}`:`M${(f2||f).join(" ")} L${f[0]+7} 134`} stroke="#f5cc85" strokeWidth="2" fill="none"/>}
 </svg>
}
function Guide({entry,es}){
 const diagram=POSES[entry.pose];
 if(entry.custom)return <p className="whitespace-pre-wrap text-sm">{entry.note|| (es?"Movimiento personalizado, sin guía verificada.":"Custom movement, without a verified guide.")}</p>;
 return <><div className="exercise-diagrams">{diagram.frames.map((points,i)=><figure key={i}><Pose points={points} support={diagram.support} equipment={entry.equipment} pose={entry.pose} title={i?(es?"Ejecución":"Movement"):(es?"Inicio":"Start")}/><figcaption>{i?(es?"Ejecución":"Movement"):(es?"Inicio":"Start")}</figcaption></figure>)}</div><ol className="grid gap-3 pl-5 list-decimal text-sm">{entry.steps.map((step,i)=><li key={i}>{step[es?1:0]}</li>)}</ol><p className="text-xs text-muted-foreground">{es?"Ilustración esquemática educativa. No sustituye una demostración profesional.":"Educational schematic illustration. Not a substitute for professional demonstration."} <a href={entry.source} target="_blank" rel="noreferrer" className="underline">{es?"Fuente y demostración":"Source and demonstration"}</a>.</p></>
}
export default function ExerciseExplorer({state,onChange,group,equipment,time,onLog}){
 const {language}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en,i=es?1:0;
 const [view,setView]=useState(null),[query,setQuery]=useState(""),[filter,setFilter]=useState(group),[gear,setGear]=useState(equipment),[entry,setEntry]=useState(null),[error,setError]=useState("");
 const custom=state.customExercises||[];
 const names={body:s("Without weights","Sin pesas"),weights:s("With weights","Con pesas"),band:s("Resistance band","Banda elástica")};
 const results=catalogResults({group:filter,equipment:gear,query,custom});
 const featured=catalogResults({group,equipment,custom}).slice(0,time<=15?1:time<60?2:3);
 function browse(){setQuery("");setFilter(group);setGear(equipment);setView("browse")}
 function guide(x){setEntry(x);setView("guide")}
 function log(x){setView(null);onLog(x.name[i])}
 function save(e){e.preventDefault();const f=new FormData(e.currentTarget),x={id:"custom-"+crypto.randomUUID(),title:String(f.get("name")).trim(),group:f.get("group"),equipment:f.get("equipment"),note:String(f.get("note")).trim()},next=[...custom,x];if(!validCustomExercises(next)){setError(s("Enter a valid name. You can save up to 100 movements.","Introduce un nombre válido. Puedes guardar hasta 100 movimientos."));return}onChange({...state,customExercises:next});setFilter("all");setGear("all");setQuery(x.title);setView("browse")}
 const row=x=><div className="exercise-row" key={x.id}><span className="min-w-0 break-words">{x.name[i]}{x.custom&&<small className="block text-muted-foreground">{s("Custom","Personalizado")}</small>}</span><div className="exercise-row-actions"><Button variant="ghost" size="sm" onClick={()=>guide(x)}><BookOpen/>{s("Guide","Guía")}</Button><Button variant="outline" size="sm" onClick={()=>log(x)}>{s("Log","Registrar")}</Button></div></div>;
 return <><div className="grid gap-2">{featured.length?featured.map(row):<p className="text-sm text-muted-foreground">{s("Explore another equipment option or add your own movement.","Explora otro equipo o añade un movimiento propio.")}</p>}</div><div className="exercise-catalog-actions"><Button variant="outline" onClick={browse}><Search/>{s("Find movements","Buscar movimientos")}</Button><Button variant="outline" onClick={()=>{setError("");setView("create")}}><Plus/>{s("Add custom","Agregar personalizado")}</Button></div>
 <Modal open={!!view} title={view==="guide"?entry?.name[i]:view==="create"?s("Custom movement","Movimiento personalizado"):s("Movement library","Biblioteca de movimientos")} onClose={()=>setView(null)} wide closeLabel={s("Close","Cerrar")} contentKey={view||"closed"}>{view&&<div className="grid gap-4">
 {view==="browse"&&<><Input aria-label={s("Search movements","Buscar movimientos")} placeholder={s("Search by name…","Buscar por nombre…")} value={query} onChange={e=>setQuery(e.target.value)}/><div className="grid gap-2 sm:grid-cols-2"><label className="grid gap-1 text-sm">{s("Muscle group","Grupo muscular")}<Select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{s("All groups","Todos los grupos")}</option>{Object.entries(MUSCLES).map(([k,m])=><option key={k} value={k}>{m.name[i]}</option>)}</Select></label><label className="grid gap-1 text-sm">{s("Equipment","Equipo")}<Select value={gear} onChange={e=>setGear(e.target.value)}><option value="all">{s("All equipment","Todo el equipo")}</option>{EQUIPMENT.map(k=><option key={k} value={k}>{names[k]}</option>)}</Select></label></div><p className="text-xs text-muted-foreground">{results.length} {s("movements","movimientos")}</p>{results.map(row)}{!results.length&&<p>{s("No matching movements.","No hay movimientos que coincidan.")}</p>}<Button variant="outline" onClick={()=>{setError("");setView("create")}}><Plus/>{s("Add custom","Agregar personalizado")}</Button></>}
 {view==="guide"&&entry&&<><Button variant="ghost" className="justify-self-start" onClick={browse}><ArrowLeft/>{s("Library","Biblioteca")}</Button><Guide entry={entry} es={es}/><Button onClick={()=>log(entry)}>{s("Log movement","Registrar movimiento")}</Button>{entry.custom&&<Button variant="outline" onClick={()=>{if(confirm(s("Remove this custom movement? Your workout history will stay.","¿Eliminar este movimiento personalizado? Se conservará tu historial."))){onChange({...state,customExercises:custom.filter(x=>x.id!==entry.id)});browse()}}}><Trash2/>{s("Remove","Eliminar")}</Button>}</>}
 {view==="create"&&<form className="grid gap-3" onSubmit={save}><label className="grid gap-1">{s("Name","Nombre")}<Input name="name" maxLength={100} required/></label><label className="grid gap-1">{s("Muscle group","Grupo muscular")}<Select name="group" defaultValue={group}>{Object.entries(MUSCLES).map(([k,m])=><option key={k} value={k}>{m.name[i]}</option>)}</Select></label><label className="grid gap-1">{s("Equipment","Equipo")}<Select name="equipment" defaultValue={equipment}>{EQUIPMENT.map(k=><option key={k} value={k}>{names[k]}</option>)}</Select></label><label className="grid gap-1">{s("Your notes (optional)","Tus notas (opcional)")}<Textarea name="note" maxLength={1000} rows={3}/></label>{error&&<p role="alert">{error}</p>}<Button type="submit">{s("Save movement","Guardar movimiento")}</Button><Button variant="ghost" type="button" onClick={browse}>{s("Cancel","Cancelar")}</Button></form>}
 </div>}</Modal></>
}
