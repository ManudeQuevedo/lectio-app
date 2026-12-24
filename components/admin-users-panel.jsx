"use client";
import {useEffect,useState} from "react";
import {Users} from "@/components/icons";
import {Card} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Badge} from "@/components/ui/badge";

const date=iso=>iso?new Date(iso).toLocaleDateString("es-MX"):"Nunca";
const when=iso=>new Date(iso).toLocaleString("es-MX",{dateStyle:"medium",timeStyle:"short"});

/** Account metadata only. Recovery actions authorize; the owner executes the reset. */
export default function AdminUsersPanel({post,busy,onReauth,onMessage}){
 const [data,setData]=useState(null);
 async function load(page=0){const result=await post({action:"list_users",page});if(result)setData(result)}
 useEffect(()=>{load()},[]);
 async function act(action,user){
  const question={
   vault_reset_approve:`¿${user.email} respondió desde su correo registrado confirmando que perdió la frase y la clave?\n\nEscribe su correo para aprobar:`,
   vault_reset_reject:`Escribe ${user.email} para rechazar la solicitud:`,
   vault_restore:`Restaurar reemplaza su bóveda actual por la anterior (la actual queda archivada). Hazlo solo si te lo pidió.\n\nEscribe su correo para restaurar:`
  }[action];
  if(prompt(question)?.trim().toLowerCase()!==user.email.toLowerCase())return;
  const result=await post({action,userId:user.id,email:user.email,requestId:user.reset_id});
  if(!result)return;
  await load(data.page);
  const done={vault_reset_approve:"Aprobado. Puede reiniciar en 48 horas.",vault_reset_reject:"Solicitud rechazada.",vault_restore:"Bóveda anterior restaurada."}[action];
  onMessage(done+(result.notified?"":" No se pudo enviar el aviso por correo."));
 }
 return <Card className="p-5 grid gap-4">
  <div className="flex flex-wrap items-center justify-between gap-2">
   <h2 className="flex items-center gap-2 font-serif text-xl font-semibold"><Users size={20} className="text-primary"/>Usuarios</h2>
   {data&&<Badge>{data.activeCount} activos en 7 días</Badge>}
  </div>
  <p className="text-xs text-muted-foreground">Activo = guardó algo en los últimos 7 días. Las solicitudes pendientes aparecen primero.</p>
  <Button size="sm" variant="ghost" className="w-fit" onClick={onReauth}>Verificar identidad para aprobar o restaurar</Button>
  {!data?<Button variant="outline" disabled={busy} onClick={()=>load()}>Cargar usuarios</Button>:<>
   <div className="grid gap-3">
    {data.users.map(u=><div key={u.id} className="grid gap-2 rounded-[2px] border border-border p-3">
     <p className="break-all text-sm font-semibold">{u.email}</p>
     <p className="text-xs text-muted-foreground">Alta: {date(u.created_at)} · Último acceso: {date(u.last_sign_in_at)} · Último guardado: {date(u.last_saved_at)} · 2FA: {u.mfa?"Sí":"No"} · Bóveda: {u.has_vault?"Sí":"No"}</p>
     {u.reset_status&&<p className="text-sm">{u.reset_status==="requested"?`Pide reiniciar su bóveda (${when(u.reset_requested_at)}).`:`Reinicio aprobado; disponible desde ${when(u.reset_available_at)}.`}</p>}
     {(u.reset_status||u.restorable)&&<div className="flex flex-wrap gap-2">
      {u.reset_status==="requested"&&<Button size="sm" disabled={busy} onClick={()=>act("vault_reset_approve",u)}>Aprobar</Button>}
      {u.reset_status&&<Button size="sm" variant="outline" disabled={busy} onClick={()=>act("vault_reset_reject",u)}>Rechazar</Button>}
      {u.restorable&&<Button size="sm" variant="outline" disabled={busy} onClick={()=>act("vault_restore",u)}>Restaurar bóveda anterior</Button>}
     </div>}
    </div>)}
    {data.users.length===0&&<p className="text-sm text-muted-foreground">No hay más usuarios.</p>}
   </div>
   <div className="flex gap-2">
    <Button size="sm" variant="outline" disabled={busy||data.page===0} onClick={()=>load(data.page-1)}>Anterior</Button>
    <Button size="sm" variant="outline" disabled={busy||data.users.length<25} onClick={()=>load(data.page+1)}>Siguiente</Button>
   </div>
  </>}
 </Card>
}
