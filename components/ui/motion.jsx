"use client";
import {useLayoutEffect,useRef} from "react";
import {playEntrance} from "@/lib/motion";

export function useEntranceMotion(ref,key,{kind="page",skipInitial=false}={}){
 const previous=useRef(key);
 useLayoutEffect(()=>{
  const changed=previous.current!==key;
  previous.current=key;
  if(skipInitial&&!changed)return;
  const media=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  return playEntrance(ref.current,{kind,media});
 },[ref,key,kind,skipInitial]);
}
