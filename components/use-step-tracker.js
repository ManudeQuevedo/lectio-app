"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {dayKey,recordSteps,stepDetector} from "@/lib/activity";
export function useStepTracker(state,onChange){
 const latest=useRef(state),callback=useRef(onChange),running=useRef(false),pending=useRef(new Map()),detector=useRef(stepDetector()),timer=useRef(null),sampleAt=useRef(0),mounted=useRef(false),asking=useRef(false),lastDisplay=useRef(0);
 latest.current=state;callback.current=onChange;
 const [active,setActive]=useState(false),[estimate,setEstimate]=useState(0),[error,setError]=useState("");
 const flush=useCallback(()=>{
  if(!pending.current.size)return;
  let next=latest.current;for(const [day,count] of pending.current)next=recordSteps(next,day,count,true);
  pending.current.clear();latest.current=next;callback.current(next);setEstimate(0);
 },[]);
 const motion=useCallback(e=>{
  if(!running.current||document.hidden)return;
  const a=e.accelerationIncludingGravity;if(!a||![a.x,a.y,a.z].every(Number.isFinite))return;
  sampleAt.current=Date.now();const count=detector.current(a.x,a.y,a.z,e.timeStamp);
  if(count){const day=dayKey();pending.current.set(day,(pending.current.get(day)||0)+count);if(Date.now()-lastDisplay.current>=1000){lastDisplay.current=Date.now();setEstimate(pending.current.get(day))}}
 },[]);
 function stop(){running.current=false;clearInterval(timer.current);window.removeEventListener("devicemotion",motion);flush();setActive(false)}
 async function start(){
  if(running.current||asking.current)return;asking.current=true;setError("");
  try{
   const Device=window.DeviceMotionEvent;if(!window.isSecureContext||!Device)throw Error("unsupported");
   if(typeof Device.requestPermission==="function"&&await Device.requestPermission()!=="granted")throw Error("denied");
   if(!mounted.current)return;detector.current=stepDetector();running.current=true;sampleAt.current=Date.now();window.addEventListener("devicemotion",motion,{passive:true});setActive(true);
   timer.current=setInterval(()=>{if(document.hidden)return;if(Date.now()-sampleAt.current>12000){stop();setError("unavailable");return}flush()},10000);
  }catch(e){if(mounted.current)setError(e.message==="denied"?"denied":"unsupported")}finally{asking.current=false}
 }
 useEffect(()=>{
  mounted.current=true;
  const visibility=()=>{if(document.hidden){flush();detector.current=stepDetector()}else sampleAt.current=Date.now()};
  const pagehide=()=>flush();
  document.addEventListener("visibilitychange",visibility);window.addEventListener("pagehide",pagehide);
  return()=>{mounted.current=false;running.current=false;clearInterval(timer.current);window.removeEventListener("devicemotion",motion);document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",pagehide)};
 },[]);
 return {active,estimate,error,start,stop};
}
