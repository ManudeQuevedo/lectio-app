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
