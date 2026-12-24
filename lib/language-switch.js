export const pathLocale=pathname=>/^\/(en|es)(?=\/|$)/.exec(pathname)?.[1]||"";
// The same public page in another language, or "" when the address carries no language.
export const localePath=(pathname,language)=>pathLocale(pathname)?"/"+language+pathname.slice(3):"";
// Translated text has a different length: hold the line being read at the same height on screen.
export function keepPlace(update,view=globalThis.window){
 if(!view||view.scrollY<=0)return update();
 const chain=[];
 for(let el=view.document.elementFromPoint(view.innerWidth/2,view.innerHeight/3);el&&el!==view.document.body;el=el.parentElement)chain.push([el,el.getBoundingClientRect().top]);
 const style=view.document.documentElement.style,anchoring=style.overflowAnchor;
 style.overflowAnchor="none";// the browser's own anchoring would correct a second time
 update();
 const kept=chain.find(([el])=>el.isConnected);
 if(kept){const moved=kept[0].getBoundingClientRect().top-kept[1];if(moved)view.scrollBy({top:moved,behavior:"instant"})}
 style.overflowAnchor=anchoring;
}
