"use client";
import {useEffect,useState} from "react";
import {UserRound} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {usePreferences} from "@/components/preferences";
import {PHOTO_EVENT,photoFromFile,readPhoto,writePhoto} from "@/lib/profile-photo";

function usePhoto(userId){
 const [photo,setPhoto]=useState("");
 useEffect(()=>{const load=()=>setPhoto(userId?readPhoto(userId):"");load();window.addEventListener(PHOTO_EVENT,load);return()=>window.removeEventListener(PHOTO_EVENT,load)},[userId]);
 return photo;
}
export function Avatar({userId,size=32}){
 const photo=usePhoto(userId);
 return <span className="grid shrink-0 place-items-center overflow-hidden rounded-full border border-border text-primary" style={{width:size,height:size}}>
  {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL, nothing to optimize */}
  {photo?<img src={photo} alt="" className="size-full object-cover"/>:<UserRound size={Math.round(size*.6)} aria-hidden="true"/>}
 </span>;
}
export function ProfilePhotoSettings({userId}){
 const {language}=usePreferences(),s=(en,es)=>language==="es"?es:en,photo=usePhoto(userId),[error,setError]=useState("");
 async function choose(e){
  const input=e.target,file=input.files?.[0];input.value="";if(!file)return;
  try{writePhoto(userId,await photoFromFile(file));setError("")}catch{setError(s("I couldn't use that image. Try another one.","No pude usar esa imagen. Prueba con otra."))}
 }
 return <div className="flex flex-wrap items-center gap-3">
  <Avatar userId={userId} size={72}/>
  <div className="grid gap-2">
   <div className="flex flex-wrap gap-2">
    <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border px-3 text-sm focus-within:outline-2 focus-within:outline-primary">{s("Choose photo","Elegir foto")}<input type="file" accept="image/*" className="sr-only" onChange={choose}/></label>
    {photo&&<Button type="button" variant="ghost" onClick={()=>writePhoto(userId,"")}>{s("Remove photo","Quitar foto")}</Button>}
   </div>
   <p className="text-xs text-muted-foreground">{s("Stays on this device. It is not uploaded or synced.","Se queda en este dispositivo. No se sube ni se sincroniza.")}</p>
   {error&&<p role="alert" className="text-xs">{error}</p>}
  </div>
 </div>;
}
