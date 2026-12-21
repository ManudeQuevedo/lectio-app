// Animate the outgoing view before swapping it. The persistent viewport then
// animates to the incoming view's measured height, including localized copy.
export function animateAuthStep(viewport,current,direction,swap,onDone,reduce=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches){
 if(reduce||!viewport?.animate||!current?.animate){swap();return null}
 const height=viewport.getBoundingClientRect().height;
 const fade=direction==="fade";
 const offset=fade?0:direction==="back"?20:-20;
 let exit,resize,entry,stopped=false,entered=false;
 function cancel(){
  if(stopped)return;
  stopped=true;
  for(const animation of [exit,resize,entry])animation?.cancel();
  viewport.style.removeProperty("height");
  delete viewport.dataset.transitioning;
  onDone?.();
 }
 try{
  viewport.style.height=height+"px";
  viewport.dataset.transitioning="true";
  exit=current.animate([{opacity:1,transform:"translateX(0)"},{opacity:0,transform:"translateX("+offset+"px)"}],{duration:fade?220:160,easing:"cubic-bezier(.4,0,1,1)",fill:"forwards"});
  exit.finished.then(()=>{if(!stopped)swap()},cancel);
 }catch{
  cancel();swap();return null;
 }
 return {cancel,enter(next){
  if(stopped||entered)return;
  entered=true;
  if(!next?.animate){cancel();return}
  try{
   const target=next.getBoundingClientRect().height;
   resize=viewport.animate([{height:height+"px"},{height:target+"px"}],{duration:fade?340:300,easing:"cubic-bezier(.2,.8,.2,1)",fill:"both"});
   entry=next.animate([{opacity:0,transform:"translateX("+(-offset)+"px)"},{opacity:1,transform:"translateX(0)"}],{duration:fade?340:300,easing:"cubic-bezier(.2,.8,.2,1)",fill:"both"});
   Promise.all([resize.finished,entry.finished]).then(cancel,cancel);
  }catch{cancel()}
 }};
}
