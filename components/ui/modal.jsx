"use client";
import {useCallback,useEffect,useId,useLayoutEffect,useRef,useState} from "react";
import {X} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import {useEntranceMotion} from "@/components/ui/motion";
import {waitForModalExit} from "@/lib/motion";

/**
 * Base modal shell built on the native <dialog> (focus containment and inert
 * background come from showModal()).
 * - Fixed header (title + close) and optional fixed footer.
 * - Body is the only scroll container, bounded by the dialog's max height.
 * - Escape and backdrop clicks call onClose.
 * - Focus returns to the element that opened the modal, even when the body
 *   content changes (e.g. detail → edit) while the dialog stays open.
 * Pass `contentKey` when the body switches to a different view so it scrolls
 * back to the top.
 */
// Keep the last committed dialog present while its exit animation runs.
// The caller owns the open state, so rejected confirmation never triggers exit.
export function Modal({open=true,...props}){
 const [present,setPresent]=useState(open);
 const lastOpen=useRef(props);
 useLayoutEffect(()=>{
  if(open){lastOpen.current=props;setPresent(true)}
 },[open,props]);
 const onExited=useCallback(()=>setPresent(false),[]);
 if(!open&&!present)return null;
 return <ModalDialog {...(open?props:lastOpen.current)} active={open} onExited={onExited}/>;
}
function ModalDialog({title,onClose,children,footer,wide=false,contentKey,closeLabel="Close",closeDisabled=false,className,bodyClassName,active,onExited}){
 const ref=useRef(null),body=useRef(null),trigger=useRef(null),pressedBackdrop=useRef(false),closeRef=useRef(onClose);
 const titleId=useId();
 closeRef.current=onClose;
 useLayoutEffect(()=>{
  const el=ref.current;
  trigger.current=document.activeElement instanceof HTMLElement&&document.activeElement!==document.body?document.activeElement:null;
  if(!el.open)el.showModal();
  return()=>{
   if(el.open)el.close();
   const target=trigger.current;
   if(target?.isConnected&&!target.closest("dialog:not([open])"))target.focus({preventScroll:true});
  };
 },[]);
 useEffect(()=>{
  body.current?.scrollTo?.({top:0});
  // When the body view changes in place, keep focus inside the dialog.
  const el=ref.current;
  if(el?.open&&!el.contains(document.activeElement)){
   const next=body.current?.querySelector("[autofocus],input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),[href],[tabindex]:not([tabindex='-1'])");
   (next||el.querySelector("header button"))?.focus({preventScroll:true});
  }
 },[contentKey]);
 useEntranceMotion(body,contentKey,{kind:"panel",skipInitial:true});
 useLayoutEffect(()=>{
  if(active)return;
  return waitForModalExit(ref.current,onExited,{media:window.matchMedia?.("(prefers-reduced-motion: reduce)")});
 },[active,onExited]);
 return <dialog
  ref={ref}
  aria-labelledby={titleId}
  data-wide={wide||undefined}
  data-closing={!active||undefined}
  onKeyDownCapture={e=>{if(!active){e.preventDefault();e.stopPropagation()}}}
  onSubmitCapture={e=>{if(!active){e.preventDefault();e.stopPropagation()}}}
  onCancel={e=>{e.preventDefault();e.stopPropagation();if(active&&!closeDisabled)closeRef.current()}}
  onPointerDown={e=>{pressedBackdrop.current=active&&!closeDisabled&&e.target===ref.current}}
  onClick={e=>{if(active&&!closeDisabled&&pressedBackdrop.current&&e.target===ref.current)closeRef.current();pressedBackdrop.current=false}}
  className={cn("lectio-modal fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-xl rounded-[2px] border border-border bg-card glass-surface p-0 text-foreground shadow-2xl max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:m-0 max-sm:w-full max-sm:max-w-none",className)}
 >
  <header className="lectio-modal-header flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3.5 sm:px-6 sm:py-4">
   <h2 id={titleId} className="editorial-title min-w-0 break-words text-2xl">{title}</h2>
   <Button variant="ghost" size="icon" aria-label={closeLabel} disabled={!active||closeDisabled} onClick={()=>{if(active&&!closeDisabled)closeRef.current()}}><X/></Button>
  </header>
  <div ref={body} inert={!active} className={cn("lectio-modal-body min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6",!footer&&"max-sm:pb-[max(1.25rem,env(safe-area-inset-bottom))]",bodyClassName)}>{children}</div>
  {footer&&<footer inert={!active} className="lectio-modal-footer shrink-0 border-t border-border px-5 py-3.5 max-sm:pb-[max(.875rem,env(safe-area-inset-bottom))] sm:px-6">{footer}</footer>}
 </dialog>;
}
