"use client";
import {useEffect} from "react";
// Plays each [data-reveal] element's entrance once, the first time it scrolls into view.
// Content is only hidden after this runs, and never for reduced motion, so nothing depends on it.
export function useReveal(ref){
 useEffect(()=>{
  const root=ref.current;
  if(!root||!window.IntersectionObserver||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const seen=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   entry.target.dataset.reveal="in";seen.unobserve(entry.target);
  }),{threshold:.3});
  root.querySelectorAll("[data-reveal]").forEach(element=>{element.dataset.reveal="wait";seen.observe(element)});
  return()=>{seen.disconnect();root.querySelectorAll("[data-reveal]").forEach(element=>{element.dataset.reveal=""})};
 },[ref]);
}
