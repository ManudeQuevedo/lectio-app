"use client";
import {useEffect,useRef,useState} from "react";
import {BookOpen,Brain,Check,Clock,Link2,NotebookPen,Play,Pause,Sparkles,Target} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {Card} from "@/components/ui/card";
import {Input,Textarea,Select,Checkbox} from "@/components/ui/input";
import {Badge} from "@/components/ui/badge";
import {usePreferences} from "@/components/preferences";
import {useEntranceMotion} from "@/components/ui/motion";
import {actionsOf,connectionsOf,dueReviews,reviewSchedule,knowledgeEntries,createAction,completeAction,connectIdeas,saveReview,localDay,activityCalendar,quickPage,sessionMinutes} from "@/lib/growth";
import {dashboardLayout} from "@/lib/intentional-dashboard";

const fieldClass="grid gap-1.5 text-sm text-muted-foreground";
const dateFormat=(day,lang)=>new Date(day+"T12:00:00").toLocaleDateString(lang==="es"?"es-MX":"en-US",{day:"numeric",month:"short",year:"numeric"});
function Field({label,children}){return <label className={fieldClass}>{label}{children}</label>}
function Panel({title,children}){return <Card className="grid gap-4 p-4 sm:p-6"><h2 className="editorial-title text-2xl">{title}</h2>{children}</Card>}
function Empty({children}){return <div className="border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{children}</div>}

export function ReadingSession({book,goal,onSubmit,onDirtyChange}){
 const {t}=usePreferences();
 const [page,setPage]=useState(String(Math.min(book.pages,book.page+1)));
 const [minutes,setMinutes]=useState("");
 const [chapter,setChapter]=useState(false);
 const [elapsed,setElapsed]=useState(0),[started,setStarted]=useState(null),[now,setNow]=useState(0);
 useEffect(()=>{if(started===null)return;const tick=()=>setNow(Date.now());tick();const id=setInterval(tick,250);return()=>clearInterval(id)},[started]);
 const ms=elapsed+(started===null?0:Math.max(0,now-started));
 const seconds=Math.floor(ms/1000),clock=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,"0")).join(":");
 const measured=sessionMinutes(ms);
 const delta=Math.max(0,Number(page)-book.page);
 const remaining=Math.max(0,book.pages-book.page);
 const isValid=Number.isInteger(Number(page))&&delta>0&&Number(page)<=book.pages;
 function toggle(){
  const time=Date.now();
  onDirtyChange?.(true);
  if(started===null){setNow(time);setStarted(time)}else{setElapsed(v=>v+Math.max(0,time-started));setStarted(null)}
 }
 return <form className="grid gap-5" onSubmit={e=>{e.preventDefault();if(!isValid)return;const actual=elapsed+(started===null?0:Math.max(0,Date.now()-started));onSubmit({page,minutes:minutes!==""?minutes:sessionMinutes(actual),chapter:chapter||Number(page)===book.pages})}}>
  <div><p className="font-serif text-xl">{book.title}</p><p className="text-sm text-muted-foreground">{t("Página actual")} {book.page} · {remaining} {t("páginas restantes")}</p></div>
  <div className="grid gap-3 border border-border bg-muted/50 p-4">
   <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-sm text-muted-foreground"><Clock size={16}/> {t("Temporizador opcional")}</span><span className="font-mono text-2xl tabular-nums" aria-label={t("Tiempo de lectura")}>{clock}</span></div>
   <Button type="button" variant="outline" onClick={toggle}>{started===null?<Play/>:<Pause/>}{t(started===null?(elapsed?"Reanudar":"Iniciar temporizador"):"Pausar")}</Button>
  </div>
  <Field label={t("Páginas rápidas")}><div className="flex flex-wrap gap-2">{[...new Set([1,5,10,15,goal])].sort((a,b)=>a-b).filter(n=>n<=remaining).map(n=><Button key={n} type="button" size="sm" variant={Number(page)===book.page+n?"secondary":"outline"} onClick={()=>{setPage(String(quickPage(book.page,book.pages,n)));onDirtyChange?.(true)}}>+{n}</Button>)}<Button type="button" size="sm" variant={Number(page)===book.pages?"secondary":"outline"} onClick={()=>{setPage(String(book.pages));onDirtyChange?.(true)}}>{t("Última página")}</Button></div></Field>
  <Field label={t("Página en la que terminaste")}><Input type="number" min={book.page+1} max={book.pages} value={page} required onChange={e=>{setPage(e.target.value);onDirtyChange?.(true)}}/></Field>
  <p className="text-sm text-muted-foreground" aria-live="polite">{delta} {t("páginas en esta sesión")} · +{delta*2+10} XP {t("base")}</p>
  <Field label={t("Minutos de lectura (opcional)")}><Input type="number" min="0" max="1440" value={minutes} placeholder={String(measured)} onChange={e=>{setMinutes(e.target.value);onDirtyChange?.(true)}}/></Field>
  <label className="flex items-center gap-2 border border-border bg-muted p-3 text-sm"><Checkbox checked={chapter||Number(page)===book.pages} disabled={Number(page)===book.pages} onChange={e=>{setChapter(e.target.checked);onDirtyChange?.(true)}}/>{t("Terminé un capítulo (reflexión obligatoria)")}</label>
  <Button type="submit" disabled={!isValid}>{t(chapter||Number(page)===book.pages?"Guardar y reflexionar":"Guardar lectura")}</Button>
 </form>
}
export function ActivityHistory({state,today}){
 const {t,language}=usePreferences();const cells=activityCalendar(state,35,today);
 return <Panel title={t("Calendario de actividad")}><div className="grid grid-cols-7 gap-1.5">{cells.map(c=><div key={c.date} title={dateFormat(c.date,language)+" · "+c.pages+" "+t("páginas")} aria-label={dateFormat(c.date,language)+": "+c.pages+" "+t("páginas")} className={"flex min-h-10 flex-col items-center justify-center border border-border text-xs font-mono "+(c.pages?"bg-secondary text-primary":"bg-muted/40 text-muted-foreground")}><span>{c.date.slice(-2)}</span>{c.pages>0&&<span className="text-[10px]">{c.pages}</span>}</div>)}</div><p className="text-xs text-muted-foreground">{t("Últimos 35 días")} · {cells.filter(c=>c.pages).length} {t("días activos")}</p></Panel>
}
export function GrowthHome({state,onChange,onEdit,onJournal,initialTab="vault",initialEntry=null}){
 const {t,language}=usePreferences();
 const [tab,setTab]=useState(initialTab),[query,setQuery]=useState(""),[book,setBook]=useState(""),[error,setError]=useState("");
 const [actionEntry,setActionEntry]=useState(initialEntry),[actionText,setActionText]=useState(()=>{const e=state.entries.find(e=>e.id===initialEntry);return e?.action||e?.apply||""}),[actionDue,setActionDue]=useState(localDay());
 const [completion,setCompletion]=useState(null),[evidence,setEvidence]=useState("");
 const [review,setReview]=useState(null),[answer,setAnswer]=useState(""),[confidence,setConfidence]=useState("2"),[revealed,setRevealed]=useState(false);
 const [from,setFrom]=useState(""),[to,setTo]=useState(""),[note,setNote]=useState("");
 const day=localDay(),lookup=id=>state.entries.find(e=>e.id===id),bookTitle=e=>state.books.find(b=>b.id===e?.bookId)?.title||t("Libro");
 const entries=knowledgeEntries(state,query,book),due=dueReviews(state,day),actions=actionsOf(state);
 function apply(fn,msg,after){try{onChange(fn(),t(msg));setError("");after?.()}catch(e){setError(t(e.message))}}
 function show(next){setTab(next);setError("");setActionEntry(null);setCompletion(null);setReview(null)}
 function startAction(e){setTab("actions");setActionEntry(e.id);setActionText(e.action||e.apply||"");setActionDue(day);setError("")}
 function startReview(e){setReview(e.id);setAnswer("");setConfidence("2");setRevealed(false);setError("")}
 const reviewEntry=lookup(review);
 const tabContent=useRef(null);
 useEntranceMotion(tabContent,tab,{kind:"panel",skipInitial:true});
 return <div ref={tabContent} className="grid gap-5">
  <div className="flex flex-wrap gap-2" role="group" aria-label={t("Área de aprendizaje")}>{[["vault","Conocimiento",BookOpen],["actions","Acciones",Target],["review","Repaso activo",Brain]].map(([key,label,Icon])=><Button key={key} variant={tab===key?"secondary":"outline"} aria-pressed={tab===key} onClick={()=>show(key)}><Icon/> {t(label)}{key==="review"&&due.length>0?" · "+due.length:""}</Button>)}</div>
  {error&&<p role="alert" className="border border-border bg-muted p-3 text-sm text-destructive">{error}</p>}
  {tab==="vault"&&<>
   <Card className="grid gap-3 p-4 sm:grid-cols-2"><Input value={query} onChange={e=>setQuery(e.target.value)} aria-label={t("Buscar ideas")} placeholder={t("Buscar ideas")}/><Select value={book} onChange={e=>setBook(e.target.value)} aria-label={t("Filtrar por libro")}><option value="">{t("Todos los libros")}</option>{state.books.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</Select></Card>
   {!state.entries.length?<Empty><p>{t("Tu conocimiento empieza con una reflexión.")}</p><Button className="mt-3" onClick={onJournal}>{t("Ver diario")}</Button></Empty>:!entries.length?<Empty>{t("No encontramos resultados. Prueba otro término.")}</Empty>:<div className="grid gap-3 md:grid-cols-2">{entries.map(e=><Card key={e.id} className="grid min-w-0 gap-3 p-4 sm:p-5"><div><Badge>{bookTitle(e)}</Badge><h2 className="mt-2 font-serif text-xl break-words">{e.chapter}</h2><p className="text-xs text-muted-foreground">{e.date}</p></div>{[["liked","Idea destacada"],["why","Por qué importa"],["critique","Contraargumento"],["apply","Aplicación"],["action","Acción propuesta"]].filter(([key])=>e[key]).map(([key,label])=><div key={key}><h3 className="text-xs font-medium text-muted-foreground">{t(label)}</h3><p className="whitespace-pre-wrap break-words font-serif leading-relaxed">{e[key]}</p></div>)}<div className="mt-auto flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={()=>onEdit(e)}><NotebookPen/> {t("Editar")}</Button><Button variant="secondary" size="sm" onClick={()=>startAction(e)}><Target/> {t("Crear acción")}</Button></div></Card>)}</div>}
   {state.entries.length>=2&&<Panel title={t("Conecta ideas")}><form className="grid gap-3" onSubmit={e=>{e.preventDefault();apply(()=>connectIdeas(state,from,to,note),"Conexión guardada",()=>{setFrom("");setTo("");setNote("")})}}><div className="grid gap-3 sm:grid-cols-2">{[[from,setFrom,"Primera reflexión"],[to,setTo,"Segunda reflexión"]].map(([v,set,label])=><Field key={label} label={t(label)}><Select value={v} onChange={e=>set(e.target.value)} required><option value="">{t("Selecciona una reflexión")}</option>{state.entries.map(e=><option key={e.id} value={e.id}>{bookTitle(e)} · {e.chapter}</option>)}</Select></Field>)}</div><Field label={t("¿Cómo se relacionan estas ideas?")}><Textarea required minLength={12} maxLength={4000} value={note} onChange={e=>setNote(e.target.value)}/></Field><Button type="submit"><Link2/> {t("Guardar conexión")}</Button></form>{connectionsOf(state).map(c=><div key={c.id} className="border-t border-border pt-3"><p className="text-sm font-medium">{bookTitle(lookup(c.from))} · {lookup(c.from)?.chapter} ↔ {bookTitle(lookup(c.to))} · {lookup(c.to)?.chapter}</p><p className="break-words whitespace-pre-wrap font-serif">{c.note}</p></div>)}</Panel>}
  </>}
  {tab==="actions"&&<>
   <Panel title={t("De la lectura a la acción")}><p className="text-sm text-muted-foreground">{t("Convierte una enseñanza en un compromiso concreto y registra el resultado.")}</p>{state.entries.length?<form className="grid gap-3" onSubmit={e=>{e.preventDefault();apply(()=>createAction(state,actionEntry,actionText,actionDue,day),"Acción guardada",()=>{setActionEntry(null);setActionText("");setActionDue(day)})}}><Field label={t("Reflexión de origen")}><Select value={actionEntry||""} onChange={e=>{const selected=lookup(e.target.value);setActionEntry(e.target.value);setActionText(selected?.action||selected?.apply||"")}} required><option value="">{t("Selecciona una reflexión")}</option>{state.entries.map(e=><option key={e.id} value={e.id}>{bookTitle(e)} · {e.chapter}</option>)}</Select></Field><Field label={t("Acción concreta")}><Textarea required maxLength={4000} value={actionText} onChange={e=>setActionText(e.target.value)}/></Field><Field label={t("Fecha objetivo")}><Input type="date" min={day} value={actionDue} onChange={e=>setActionDue(e.target.value)} required/></Field><Button type="submit"><Target/> {t("Crear acción")}</Button></form>:<Empty>{t("Escribe una reflexión para crear tu primera acción.")}</Empty>}</Panel>
   <div className="grid gap-3 md:grid-cols-2">{[...actions].sort((a,b)=>Number(Boolean(a.completed))-Number(Boolean(b.completed))||a.due.localeCompare(b.due)).map(a=><Card className="grid gap-3 p-4 sm:p-5" key={a.id}><div className="flex flex-wrap items-center justify-between gap-2"><Badge>{t(a.completed?"Completado":a.due<day?"Vencido":"Pendiente")}</Badge><p className="text-xs text-muted-foreground">{dateFormat(a.due,language)}</p></div><p className="text-sm text-muted-foreground">{bookTitle(lookup(a.entryId))} · {lookup(a.entryId)?.chapter}</p><p className="font-serif text-lg break-words whitespace-pre-wrap">{a.text}</p>{a.completed?<><p className="text-sm text-muted-foreground">{t("Resultado")} · {dateFormat(a.completed,language)}</p><p className="break-words whitespace-pre-wrap">{a.evidence}</p>{dashboardLayout(state).showXP&&<p className="text-xs text-primary">+50 XP</p>}</>:completion===a.id?<form className="grid gap-2" onSubmit={e=>{e.preventDefault();apply(()=>completeAction(state,a.id,evidence,day),"Acción completada · +50 XP",()=>{setCompletion(null);setEvidence("")})}}><Field label={t("¿Qué hiciste y qué aprendiste?")}><Textarea value={evidence} onChange={e=>setEvidence(e.target.value)} required minLength={12} maxLength={4000}/></Field><Button type="submit"><Check/> {t("Confirmar aplicación")}</Button><Button type="button" variant="ghost" onClick={()=>setCompletion(null)}>{t("Cancelar")}</Button></form>:<Button variant="outline" onClick={()=>{setCompletion(a.id);setEvidence("")}}>{t("Registrar resultado")}</Button>}</Card>)}</div>
  </>}
  {tab==="review"&&<>
   <Panel title={t("Repaso activo")}><p className="text-sm text-muted-foreground">{t("Recuerda la idea sin mirar tus notas. Después compárala y evalúa tu confianza.")}</p><div className="flex items-center gap-2 text-sm"><Brain size={18}/> {due.length} {t("repasos disponibles")}</div>{reviewEntry&&<form className="grid gap-4" onSubmit={e=>{e.preventDefault();apply(()=>saveReview(state,reviewEntry.id,answer,confidence,day),"Repaso guardado",()=>{setReview(null);setRevealed(false)})}}><div className="border border-border p-4"><p className="text-xs text-muted-foreground">{bookTitle(reviewEntry)}</p><h3 className="font-serif text-xl">{reviewEntry.chapter}</h3><Field label={t("¿Qué recuerdas, qué cuestionas y cómo lo aplicarías?")}><Textarea value={answer} onChange={e=>{setAnswer(e.target.value);setRevealed(false)}} required minLength={12} maxLength={4000}/></Field></div>{!revealed?<Button type="button" disabled={answer.trim().length<12} onClick={()=>setRevealed(true)}>{t("Comparar con mi reflexión")}</Button>:<><div className="grid gap-2 border border-border bg-muted p-4"><h3 className="font-semibold">{t("Tu reflexión original")}</h3>{[reviewEntry.liked,reviewEntry.why,reviewEntry.critique,reviewEntry.apply].filter(Boolean).map((v,i)=><p className="font-serif whitespace-pre-wrap break-words" key={i}>{v}</p>)}</div><Field label={t("¿Qué tan bien lo recordaste?")}><Select value={confidence} onChange={e=>setConfidence(e.target.value)}><option value="1">{t("Difícil")}</option><option value="2">{t("Bien")}</option><option value="3">{t("Fácil")}</option></Select></Field><Button type="submit">{t("Guardar repaso")}</Button></>}<Button type="button" variant="ghost" onClick={()=>setReview(null)}>{t("Cancelar")}</Button></form>}</Panel>
   {!reviewEntry&&<div className="grid gap-3 md:grid-cols-2">{due.map(e=><Card key={e.id} className="grid gap-3 p-4"><p className="text-xs text-muted-foreground">{bookTitle(e)}</p><h3 className="font-serif text-xl">{e.chapter}</h3><Button onClick={()=>startReview(e)}><Brain/> {t("Repasar")}</Button></Card>)}</div>}
   {!due.length&&<Empty>{state.entries.length?t("Estás al día con tus repasos."):t("Escribe una reflexión para comenzar los repasos.")}</Empty>}
   {state.entries.length>0&&<Panel title={t("Próximos repasos")}>{state.entries.map(e=>({e,...reviewSchedule(state,e)})).filter(x=>x.due>day).sort((a,b)=>a.due.localeCompare(b.due)).map(({e,due:date,history})=><div key={e.id} className="flex justify-between gap-3 border-b border-border pb-2 text-sm"><span>{bookTitle(e)} · {e.chapter} <span className="text-xs text-muted-foreground">({history.length} {t("repasos")})</span></span><span className="shrink-0 text-muted-foreground">{dateFormat(date,language)}</span></div>)}</Panel>}
  </>}
 </div>
}
