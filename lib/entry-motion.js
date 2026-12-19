// An explicit sign-in intent survives an OAuth redirect, but not a normal reload
// after the first authenticated session has consumed it.
const KEY="melior-entry-motion";
const MAX_AGE=15*60*1000;
let memory=null;
function storage(){try{return typeof window!=="undefined"?window.sessionStorage:null}catch{return null}}
export function markEntryIntent(now=Date.now(),store=storage()){
 memory=now;
 try{store?.setItem(KEY,String(now))}catch{}
}
export function clearEntryIntent(store=storage()){
 memory=null;
 try{store?.removeItem(KEY)}catch{}
}
export function consumeEntryIntent(now=Date.now(),store=storage()){
 let value=memory;
 try{const saved=store?.getItem(KEY);if(saved!=null)value=Number(saved)}catch{}
 clearEntryIntent(store);
 return Number.isFinite(value)&&value<=now&&now-value<=MAX_AGE;
}
export function entryMotionAllowed(){
 return typeof window!=="undefined"&&!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
}
