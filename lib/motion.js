// Presentation-only route identity; data mutations, filters and typing do not replay it.
export function sectionMotionKey(view,{knowledgeSection="",growthTab="",growthEntry="",journalTab="",focusActive=false}={}){
 if(focusActive)return "focus";
 if(view==="conocimiento")return JSON.stringify([view,knowledgeSection,...(knowledgeSection==="vault"?[growthTab,growthEntry]:[])]);
 if(view==="diario")return JSON.stringify([view,journalTab]);
 return view;
}

// Never hide content or delay route changes if the API is absent or motion is reduced.
export function playEntrance(element,{kind="page",media}={}){
 if(!element||media?.matches||typeof element.animate!=="function")return ()=>{};
 const small=kind==="panel";
 let animation;
 try{
  animation=element.animate([
   {opacity:small ? .82 : .74,transform:"translateY("+(small?3:6)+"px)"},
   {opacity:1,transform:"translateY(0)"}
  ],{duration:small?150:190,easing:"cubic-bezier(.2,.75,.25,1)",fill:"none"});
 }catch{return ()=>{}}
 const stop=()=>animation.cancel();
 const preferenceChanged=()=>{if(media.matches)stop()};
 media?.addEventListener?.("change",preferenceChanged);
 return ()=>{media?.removeEventListener?.("change",preferenceChanged);stop()};
}

// Native dialog stays in the top layer until its exit finishes. Timeout covers
// missing/interruptible animation events; reduced motion never waits.
export function waitForModalExit(element,onDone,{media,schedule=setTimeout,unschedule=clearTimeout}={}){
 if(!element||media?.matches){onDone();return ()=>{}}
 let finished=false,timer;
 function cleanup(){
  element.removeEventListener("animationend",onEnd);
  media?.removeEventListener?.("change",onPreference);
  if(timer!==undefined)unschedule(timer);
 }
 function done(){if(finished)return;finished=true;cleanup();onDone()}
 function onEnd(event){
  if(event.target===element&&!event.pseudoElement&&["melior-modal-exit","melior-sheet-exit"].includes(event.animationName))done();
 }
 function onPreference(){if(media.matches)done()}
 element.addEventListener("animationend",onEnd);
 media?.addEventListener?.("change",onPreference);
 timer=schedule(done,230);
 return ()=>{finished=true;cleanup()};
}
