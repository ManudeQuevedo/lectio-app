"use client";
import {useEffect,useId,useRef,useState} from "react";
import {Mail,RefreshCw,ChevronLeft,ChevronRight} from "@/components/icons";
import {Card} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Select,Textarea} from "@/components/ui/input";
import {BETA_REJECTION_REASONS,validateBetaRejection,rejectionLabel,rejectionMessage,canReconsiderRejection} from "@/lib/beta-rejection";
import {Badge} from "@/components/ui/badge";
import {getSupabase} from "@/lib/supabase";

const filters=[["verified","Por aprobar"],["pending","Sin verificar"],["inviting","Requiere revisión"],["invited","Invitadas"],["rejected","Rechazadas"]];
const fmt=value=>value?new Date(value).toLocaleString("es-MX",{dateStyle:"medium",timeStyle:"short"}):"—";
const errors={forbidden:"Por seguridad, esta acción requiere un código 2FA de los últimos 5 minutos. Verifica tu código aquí mismo y repite la acción.",unavailable:"No se pudo consultar la beta. Intenta actualizar.",not_verified:"La solicitud ya no está disponible para aprobar.",review_required:"No se pudo confirmar el envío. Revisa Supabase y Resend antes de intentar nuevamente. La solicitud quedó protegida contra duplicados.",invalid_request:"Solicitud inválida.",invalid_rejection_reason:"Selecciona un motivo válido y, si elegiste Otro, escribe una explicación breve."};

export default function BetaAdminPanel({config,onReauth}){
 const [filter,setFilter]=useState("verified"),[page,setPage]=useState(0),[version,refresh]=useState(0),[data,setData]=useState(null),[loading,setLoading]=useState(true),[selected,setSelected]=useState(""),[decision,setDecision]=useState("approve"),[reason,setReason]=useState(""),[note,setNote]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[actionError,setActionError]=useState(""),[message,setMessage]=useState("");
 const inFlight=useRef(false),reasonId=useId(),noteId=useId();
 const validRejection=validateBetaRejection(reason,note);
 function beginDecision(email,action){setReason("");setNote("");setActionError("");setMessage("");setDecision(action);setSelected(email)}
 function cancelDecision(){setReason("");setNote("");setSelected("")}
 async function request(options={}){
  const {data:sessionData}=await getSupabase(config).auth.getSession();
  const token=sessionData?.session?.access_token;
  if(!token)throw Error("forbidden");
  const res=await fetch("/api/admin/beta"+(options.method?"":"?status="+filter+"&page="+page),{...options,cache:"no-store",headers:{Authorization:"Bearer "+token,...(options.method?{"Content-Type":"application/json"}:{})}});
  const body=await res.json().catch(()=>({}));
  if(!res.ok)throw Error(body.error||"unavailable");
  return body;
 }
 useEffect(()=>{
  const controller=new AbortController();let live=true;
  setLoading(true);setData(null);setError("");
  request({signal:controller.signal}).then(body=>{if(live)setData(body)}).catch(e=>{if(live)setError(errors[e.message]||errors.unavailable)}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false;controller.abort()};
 },[filter,page,version,config]);
 async function decide(){
  if(!selected||inFlight.current||(decision==="reject"&&!validRejection))return;
  inFlight.current=true;setBusy(true);setActionError("");setMessage("");
  try{
   const result=await request({method:"POST",body:JSON.stringify({action:decision,email:selected,...(decision==="reject"?{reason:validRejection.reason,...(validRejection.note?{note:validRejection.note}:{})}:{})})});
   setMessage(decision==="reject"?(result.mailStatus==="accepted"?"Solicitud rechazada; correo aceptado por Resend: ":"Solicitud rechazada; revisa el envío del correo en Resend: ")+selected+".":decision==="block_followup"?"Seguimiento bloqueado para "+selected+".":"Invitación enviada a "+selected+".");if(decision==="reject")setFilter("rejected");cancelDecision();setPage(0);refresh(v=>v+1);
  }catch(e){
   if(e.message!=="invalid_rejection_reason")cancelDecision();setActionError(errors[e.message]||errors.unavailable);
   if(e.message==="review_required"){setFilter("inviting");setPage(0)}
   else if(e.message==="not_verified"){setPage(0);refresh(v=>v+1)}
  }finally{setBusy(false);inFlight.current=false}
 }
 return <Card className="p-5 grid gap-4" aria-labelledby="beta-admin-title">
  <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Mail size={20} className="text-primary" aria-hidden="true"/><h2 id="beta-admin-title" className="font-serif text-xl font-semibold">Solicitudes de acceso a beta</h2></div><Button variant="outline" size="sm" disabled={busy||loading} onClick={()=>refresh(v=>v+1)}><RefreshCw size={15} aria-hidden="true"/> Actualizar</Button></div>
  <p className="text-sm text-muted-foreground">Solo se pueden invitar personas que confirmaron su correo. Las invitaciones utilizan la plantilla de Supabase de Melior.</p>
  <div role="group" aria-label="Estado de las solicitudes" className="flex flex-wrap gap-2">{filters.map(([value,label])=><Button key={value} type="button" size="sm" variant={filter===value?"default":"outline"} aria-pressed={filter===value} disabled={busy} onClick={()=>{setFilter(value);setPage(0);setSelected("");setActionError("");setMessage("")}}>{label}</Button>)}</div>
  {message&&<p role="status" className="text-sm break-all">{message}</p>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  {actionError&&<div role="alert" className="grid gap-2 justify-items-start"><p className="text-sm text-destructive">{actionError}</p>{actionError===errors.forbidden&&onReauth&&<Button size="sm" onClick={onReauth}>Verificar con código 2FA</Button>}</div>}
  {filter==="inviting"&&<p className="text-sm text-muted-foreground">Estas solicitudes pueden tener un envío en curso o incierto. Comprueba el historial de Supabase y Resend; no se reenvían automáticamente.</p>}
  <div aria-busy={loading||busy} className="grid gap-2">
   {loading?<p role="status" className="text-sm text-muted-foreground">Cargando solicitudes…</p>:data&&data.rows.length===0?<p className="text-sm text-muted-foreground">No hay solicitudes en este estado.</p>:data?.rows.map(row=><div key={row.email} className="rounded-xl border border-border p-3 grid gap-2">
    <div className="flex flex-wrap justify-between items-start gap-2"><div className="min-w-0"><p className="font-medium break-all">{row.email}</p><p className="text-xs text-muted-foreground">Solicitud: {fmt(row.created_at)} · Idioma: {row.language.toUpperCase()}</p>{row.verified_at&&<p className="text-xs text-muted-foreground">Verificada: {fmt(row.verified_at)}</p>}{row.invited_at&&<p className="text-xs text-muted-foreground">Invitada: {fmt(row.invited_at)}</p>}</div><Badge>{filters.find(([value])=>value===row.status)?.[1]}</Badge></div>
    {row.rejection_reason&&<div className="rounded-lg bg-secondary/50 p-3 grid gap-1 text-sm"><p><span className="font-medium">Motivo: </span>{rejectionLabel(row.rejection_reason)}</p>{row.rejection_note&&<p className="whitespace-pre-wrap break-words">{row.rejection_note}</p>}{row.rejected_at&&<p className="text-xs text-muted-foreground">Rechazada: {fmt(row.rejected_at)}</p>}<p className="text-xs">Correo: {row.rejection_mail_status==="accepted"?"Aceptado por Resend":row.rejection_mail_status?"Pendiente de revisión":"Sin envío registrado"}{row.rejection_mail_at?" · "+fmt(row.rejection_mail_at):""}</p>{row.rejection_mail_id&&<p className="text-xs break-all">ID Resend: {row.rejection_mail_id}</p>}{row.rejection_mail_text&&<details className="text-xs"><summary>Ver correo registrado</summary><p className="font-medium mt-2">{row.rejection_mail_subject}</p><p className="whitespace-pre-wrap break-words">{row.rejection_mail_text}</p></details>}{row.followup_blocked&&<p className="text-xs">No contactar de nuevo.</p>}</div>}
    {row.status==="rejected"&&canReconsiderRejection(row.rejection_reason)&&!row.followup_blocked&&<div className="flex flex-wrap gap-2">{selected===row.email?<><p className="text-sm w-full">{decision==="block_followup"?"¿Bloquear futuros contactos para esta solicitud?":"¿Confirmas que ahora hay plaza y deseas enviar una invitación?"}</p><Button size="sm" disabled={busy} onClick={decide}>Confirmar</Button><Button size="sm" variant="outline" disabled={busy} onClick={cancelDecision}>Cancelar</Button></>:<>{row.rejection_mail_status==="accepted"&&<Button size="sm" disabled={busy||Boolean(selected)} onClick={()=>beginDecision(row.email,"reconsider")}>Invitar ahora</Button>}<Button size="sm" variant="outline" disabled={busy||Boolean(selected)} onClick={()=>beginDecision(row.email,"block_followup")}>No contactar</Button></>}</div>}
    {row.status==="verified"&&(selected===row.email?<div className="grid gap-2"><p className="text-sm">{decision==="reject"?"¿Confirmas el rechazo y el envío del correo de notificación?":"¿Confirmas el envío de una invitación a esta dirección?"}</p>{decision==="reject"&&<div className="grid gap-2"><label htmlFor={reasonId} className="text-sm font-medium">Motivo del rechazo</label><Select id={reasonId} required disabled={busy} value={reason} onChange={e=>{setReason(e.target.value);setNote("")}}><option value="" disabled>Selecciona un motivo</option>{BETA_REJECTION_REASONS.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</Select>{reason==="other"&&<><label htmlFor={noteId} className="text-sm font-medium">Escribe el motivo que recibirá la persona</label><Textarea id={noteId} rows={3} maxLength={300} required disabled={busy} value={note} onChange={e=>setNote(e.target.value)} placeholder="Explicación breve en el idioma del solicitante (sin datos sensibles)"/></>}<p className="text-xs text-muted-foreground">El motivo se incluirá en el correo y en el registro administrativo.</p>{validRejection&&<div className="rounded-lg bg-secondary/50 p-3 text-sm grid gap-1"><p className="font-medium">Vista previa · {row.language.toUpperCase()}</p>{Object.values(rejectionMessage(reason,note,row.language)).map((part,i)=><p key={i} className="whitespace-pre-wrap break-words">{part}</p>)}</div>}</div>}<div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy||(decision==="reject"&&!validRejection)} variant={decision==="reject"?"destructive":"default"} onClick={decide}>{busy?"Procesando…":decision==="reject"?"Rechazar y enviar correo":"Confirmar y enviar"}</Button><Button size="sm" variant="outline" disabled={busy} onClick={cancelDecision}>Cancelar</Button></div></div>:<div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy||Boolean(selected)} onClick={()=>{beginDecision(row.email,"approve")}}>Aprobar e invitar</Button><Button size="sm" variant="outline" disabled={busy||Boolean(selected)} onClick={()=>{beginDecision(row.email,"reject")}}>Rechazar</Button></div>)}
   </div>)}
  </div>
  {data&&data.total>0&&<div className="flex flex-wrap justify-between items-center gap-2 text-sm"><span>{data.total} {data.total===1?"solicitud":"solicitudes"}{data.total>data.pageSize&&<> · Página {page+1} de {Math.ceil(data.total/data.pageSize)}</>}</span>{data.total>data.pageSize&&<div className="flex gap-2"><Button size="sm" variant="outline" aria-label="Página anterior" disabled={busy||loading||page===0} onClick={()=>{setSelected("");setPage(v=>v-1)}}><ChevronLeft size={16} aria-hidden="true"/></Button><Button size="sm" variant="outline" aria-label="Página siguiente" disabled={busy||loading||(page+1)*data.pageSize>=data.total} onClick={()=>{setSelected("");setPage(v=>v+1)}}><ChevronRight size={16} aria-hidden="true"/></Button></div>}</div>}
 </Card>
}
