"use client";
import {usePreferences} from "@/components/preferences";
export default function EntryHalo({stage}){
 const {language}=usePreferences();
 return <div className="melior-entry-halo" data-stage={stage}>
  <div className="melior-entry-veil" aria-hidden="true"/>
  <div className="melior-entry-orbit" aria-hidden="true"/>
  <div className="melior-entry-mark" aria-hidden="true"><span className="melior-vector melior-vector-icon"/></div>
  <span role="status" className="sr-only">{language==="es"?"Entrando a tu espacio personal.":"Entering your personal space."}</span>
 </div>
}
