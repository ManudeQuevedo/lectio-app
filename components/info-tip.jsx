"use client";
import {useEffect,useId,useRef,useState} from "react";

// An (i) that explains one term. Opens on hover, keyboard focus or tap; closes on Escape or a tap elsewhere.
export function InfoTip({term,text}){
 const [open,setOpen]=useState(false),id=useId(),root=useRef(null),touch=useRef(false);
 useEffect(()=>{if(!open)return;const outside=e=>{if(!root.current.contains(e.target))setOpen(false)},key=e=>{if(e.key==="Escape")setOpen(false)};document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key)}},[open]);
 return <span ref={root} className="info-tip" onPointerEnter={e=>{if(e.pointerType==="mouse")setOpen(true)}} onPointerLeave={e=>{if(e.pointerType==="mouse")setOpen(false)}}>
  <button type="button" aria-expanded={open} aria-describedby={open?id:undefined}
   onPointerDown={e=>{touch.current=e.pointerType!=="mouse"}}
   onFocus={e=>{if(e.target.matches(":focus-visible"))setOpen(true)}} onBlur={()=>setOpen(false)}
   onClick={()=>{const tapped=touch.current;touch.current=false;setOpen(value=>tapped?!value:true)}}>{term}<i aria-hidden="true">i</i></button>
  {open&&<span role="tooltip" id={id}>{text}</span>}
 </span>
}
