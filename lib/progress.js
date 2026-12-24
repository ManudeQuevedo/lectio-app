import {lifeOf,didHabit,comebacks,reflectionOf} from "./life.js";
import {personalOf} from "./personal.js";

const any=x=>Array.isArray(x)&&x.length>0;
// Progress starts short: a section is listed only when there is something recorded to put in it.
export function progressSections(s,date,{reading=false}={}){
 const life=lifeOf(s),logs=life.logs,year=date.slice(0,4),note=s.yearNotes?.[year];
 const books=reading&&(any(s.sessions)||any(s.entries));
 const p={
  habits:logs.length>0,
  recovery:logs.some(l=>reflectionOf(l)||l.status==="rest")||comebacks(s,date).size>0,
  causes:logs.some(reflectionOf),
  virtues:logs.some(l=>didHabit(l)&&life.habits.find(h=>h.id===l.habitId)?.virtue)||life.days.some(d=>d.virtue&&(d.intention||d.evening)),
  focus:life.focus.length>0,
  metrics:[
   logs.some(reflectionOf)&&"setbacks",
   reading&&any(s.sessions)&&"reading",
   reading&&(any(s.entries)||any(s.reviews)||any(life.sources))&&"learning",
   life.days.some(d=>d.gratitude.length)&&"gratitude"
  ].filter(Boolean),
  autonomy:personalOf(s).records.length>0,
  reset:Boolean(s.personalReset?.intention||any(s.personalReset?.actions)),
  books,
  // A written year reflection stays reachable even with reading turned off.
  year:Boolean(note&&(note.gratitude||note.highlight||note.nextFocus))||reading&&[...(s.sessions||[]),...(s.entries||[])].some(x=>x.date?.startsWith(year))
 };
 p.more=p.recovery||p.virtues||p.focus||p.metrics.length>0||p.autonomy||p.reset||p.books||p.year;
 return p;
}
