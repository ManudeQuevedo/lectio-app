export const STORAGE_KEY="lectio-v1";
export const STATUSES={want:"Por leer",reading:"Leyendo",done:"Leído"};
export const CATEGORIES=["Desarrollo personal","Ficción","No ficción","Negocios","Técnico","Filosofía","Otro"];
export const seed=()=>({version:1,books:[{id:"atomic",title:"Atomic Habits",author:"James Clear",year:2018,pages:320,cover:"https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg",category:"Desarrollo personal",status:"reading",page:0,rating:0},{id:"discipline",title:"Discipline Is Destiny",author:"Ryan Holiday",year:2022,pages:352,cover:"https://covers.openlibrary.org/b/isbn/9780593191699-L.jpg",category:"Desarrollo personal",status:"want",page:0,rating:0}],entries:[],sessions:[],goal:15,yearGoal:12});
export const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export function back(n,d=new Date()){const x=new Date(d);x.setDate(x.getDate()-n);return x;}
export const activeDays=s=>new Set(s.sessions.map(x=>x.date));
export const completed=s=>s.books.filter(b=>b.status==="done").length;
export const pagesRead=s=>s.sessions.reduce((a,x)=>a+x.pages,0);
export const pagesToday=(s,d=new Date())=>s.sessions.filter(x=>x.date===dateKey(d)).reduce((a,x)=>a+x.pages,0);
export const xp=s=>activeDays(s).size*10+pagesRead(s)*2+s.entries.length*25+completed(s)*80;
export const level=s=>Math.floor(xp(s)/150)+1;
export const rank=s=>["Aprendiz","Explorador","Lector constante","Pensador","Sabio"][Math.min(4,Math.floor((level(s)-1)/3))];
export function streak(s,d=new Date()){const days=activeDays(s);let offset=days.has(dateKey(d))?0:1,n=0;while(days.has(dateKey(back(offset+n,d))))n++;return n;}
export function bestStreak(s){let best=0,n=0,prev;for(const day of [...activeDays(s)].sort()){const [y,m,d]=day.split("-").map(Number),date=new Date(y,m-1,d);n=prev===dateKey(back(1,date))?n+1:1;best=Math.max(best,n);prev=day}return best;}
export const percent=b=>b.pages?Math.min(100,Math.round(100*b.page/b.pages)):0;
export function safeCover(s){try{const u=new URL(s);return u.protocol==="https:"?u.href:""}catch{return ""}}
export function validState(s){return s?.version===1&&Array.isArray(s.books)&&Array.isArray(s.entries)&&Array.isArray(s.sessions)&&Number.isInteger(s.goal)&&s.goal>0&&Number.isInteger(s.yearGoal)&&s.yearGoal>0&&s.books.every(b=>typeof b.id==="string"&&typeof b.title==="string"&&typeof b.author==="string"&&Number.isInteger(b.pages)&&b.pages>0&&Number.isInteger(b.page)&&b.page>=0&&b.page<=b.pages&&b.status in STATUSES)&&s.entries.every(x=>typeof x.id==="string"&&typeof x.bookId==="string"&&typeof x.chapter==="string"&&typeof x.liked==="string"&&typeof x.why==="string"&&typeof x.critique==="string"&&typeof x.date==="string")&&s.sessions.every(x=>typeof x.bookId==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isInteger(x.pages)&&x.pages>0);}
export function recordReading(s,id,page,minutes,chapter,date=dateKey()){const b=s.books.find(x=>x.id===id);if(!b||b.pendingReflection||!Number.isInteger(page)||page<=b.page||page>b.pages)throw Error("Completa la reflexión pendiente o registra una página nueva válida.");const delta=page-b.page,end=page===b.pages;return {...s,books:s.books.map(x=>x.id===id?{...x,page,status:end?"done":"reading",pendingReflection:chapter||end}:x),sessions:[...s.sessions,{id:crypto.randomUUID(),bookId:id,date,pages:delta,minutes:Math.max(0,Number(minutes)||0)}]};}
export function recordReflection(s,id,values,editing,date=dateKey()){const b=s.books.find(x=>x.id===id);if(!b)throw Error("Libro no encontrado.");const required=["liked","why","critique",...(b.category==="Desarrollo personal"?["apply","action"]:[])];const chapter=values.chapter.trim();if(!chapter||required.some(k=>String(values[k]||"").trim().length<12))throw Error("Desarrolla cada respuesta con tus propias palabras.");if(s.entries.some(x=>x.bookId===id&&x.id!==editing&&x.chapter.trim().toLowerCase()===chapter.toLowerCase()))throw Error("Ya existe una reflexión de este capítulo.");const entry={...values,chapter,bookId:id,id:editing||crypto.randomUUID(),date:editing?s.entries.find(x=>x.id===editing)?.date||date:date};return {...s,entries:editing?s.entries.map(x=>x.id===editing?entry:x):[...s.entries,entry],books:editing?s.books:s.books.map(x=>x.id===id?{...x,pendingReflection:false}:x)};}
// Open Library groups editions into works but may also index independently published
// summaries, workbooks, and study aids as works. Keep the original catalogue ranking
// while filtering clearly derivative titles. Metadata is not a guarantee of originality.
const normalizedTitle=s=>String(s||"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
const derivativeTitlePatterns=[
  /\b(?:summary|summaries|resumen|resumenes|resume|resumes|resumo|riassunto|zusammenfassung|abridged|abridgement|abridgment)\b/i,
  /\b(?:study|reading|discussion|review|revision|companion|exam prep)\s+guide\b/i,
  /\b(?:workbook|practice workbook|companion|review|critique|notes)\s+(?:of|for|to|based on|on)\b/i,
  /^guide to .+['’]s\s+/i,
  /\b(?:guia de estudio|guia de lectura|guia practica basada en|cuaderno de trabajo basado en|analisis y resena|fiche de lecture|guide de lecture)\b/i,
  /\b(?:book collection set|books collection set|book bundle|box set|boxed set|collection of \d+ books)\b/i
];
export function isBookWork(doc,query=''){
  if(!doc||typeof doc.title!=="string"||!doc.title.trim())return false;
  if(typeof doc.key!=="string"||! /^(?:\/works\/)?OL\d+W$/.test(doc.key))return false;
  const title=normalizedTitle([doc.title,doc.subtitle].filter(Boolean).join(" "));
  if(/\b(?:planner|notebook|workbook)\s*$/i.test(title))return false;
  const author=normalizedTitle(Array.isArray(doc.author_name)?doc.author_name.join(" "):"");
  // A title naming the queried author after a subtitle, but credited to someone else,
  // is commonly a derivative edition with no explicit summary marker.
  const attribution=title.match(/[:：].*\b(?:by|de|par|von)\s+([\p{L}]+(?:\s+[\p{L}]+){1,3})$/u)?.[1];
  if(attribution&&author&&normalizedTitle(query).includes(attribution)&&!author.includes(attribution))return false;
  return !derivativeTitlePatterns.some(pattern=>pattern.test(title))&&!/\b(?:quicksummary|goldmine reads|ant hive media|briskreads|sapiens editorial|start publishing notes|book summaries)\b/i.test(author);
}
export function coverSource(value){
  const url=safeCover(value);if(!url)return "";
  const parsed=new URL(url);
  if(parsed.hostname==="covers.openlibrary.org")parsed.searchParams.set("default","false");
  return parsed.href;
}
export async function searchBooks(q,signal){
  const url=new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q",q);
  url.searchParams.set("limit","50");
  url.searchParams.set("fields","key,title,subtitle,author_name,first_publish_year,cover_i,number_of_pages_median,subject");
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error("No se pudo consultar Open Library.");
  const data=await response.json(),seen=new Set();
  return (Array.isArray(data.docs)?data.docs:[]).filter(d=>isBookWork(d,q)).filter(d=>{const key=d.key.replace(/^\/works\//,"");if(seen.has(key))return false;seen.add(key);return true}).slice(0,16).map(d=>({
    source:d.key,title:d.title,author:d.author_name?.join(", ")||"",year:d.first_publish_year||"",pages:d.number_of_pages_median||"",
    cover:d.cover_i?coverSource("https://covers.openlibrary.org/b/id/"+d.cover_i+"-L.jpg"):"",
    category:d.subject?.some(s=>/self.help|self.improvement|personal growth/i.test(s))?"Desarrollo personal":"Otro"
  }));
}
