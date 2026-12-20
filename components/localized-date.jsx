"use client";
import {formatLocalDate,localeFor} from "@/lib/dates";

export default function LocalizedDateInput({value,onChange,max,language,id}){
 const shown=value?formatLocalDate(value,language):"";
 return <span className="relative inline-flex min-w-[9.5rem] items-center">
  <span className="pointer-events-none block w-full rounded-md border border-border bg-background px-3 py-2 text-sm tabular-nums">{shown}</span>
  <input id={id} type="date" lang={localeFor(language)} value={value||""} max={max} onChange={onChange} className="absolute inset-0 cursor-pointer opacity-0"/>
 </span>
}
