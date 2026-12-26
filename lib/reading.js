import {validCoverData} from "./covers.js";
import {validWelcomeState} from "./welcome.js";
import {validDashboardLayout,validRituals} from "./intentional-dashboard.js";
import {validResetState} from "./personal-reset.js";
import {validCustomExercises} from "./exercise-catalog.js";
import {validLifeContext} from "./life-context.js";
import {validWellbeing} from "./wellbeing.js";
import {validActivity} from "./activity.js";
import {validOnboarding,PALETTES} from "./onboarding.js";
import {validModules} from "./modules.js";
import {validFitness} from "./fitness.js";
import {validPersonal,personalXP} from "./personal.js";
import {validLife,lifeXP,validToday} from "./life.js";
import {validVents} from "./vents.js";
import {validMoods} from "./checkin.js";
import {validGrowth,goalDays,actionsOf} from "./growth.js";
export const STORAGE_KEY="lectio-v1";
export const STATUSES={want:"Por leer",reading:"Leyendo",done:"Leído"};
export const CATEGORIES=["Desarrollo personal","Ficción","No ficción","Negocios","Técnico","Filosofía","Otro"];
export const AUTO_CATEGORIES=["Historia","Biografía","Ciencia","Arte","Psicología"];
// Each authenticated account starts empty; examples never represent personal data.
export const seed=()=>({version:1,books:[],entries:[],sessions:[],goal:15,yearGoal:12});
export const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export function back(n,d=new Date()){const x=new Date(d);x.setDate(x.getDate()-n);return x;}
export const activeDays=s=>new Set(s.sessions.map(x=>x.date));
export const completed=s=>s.books.filter(b=>b.status==="done").length;
export const pagesRead=s=>s.sessions.reduce((a,x)=>a+x.pages,0);
export const pagesToday=(s,d=new Date())=>s.sessions.filter(x=>x.date===dateKey(d)).reduce((a,x)=>a+x.pages,0);
export const xp=s=>s.sessions.length*10+pagesRead(s)*2+goalDays(s)*20+s.entries.length*25+completed(s)*100+actionsOf(s).filter(a=>a.completed).length*50+lifeXP(s)+personalXP(s);
export const level=s=>Math.floor(xp(s)/150)+1;
export const rank=s=>["Aprendiz","Explorador","Lector constante","Pensador","Sabio"][Math.min(4,Math.floor((level(s)-1)/3))];
export function streak(s,d=new Date()){const days=activeDays(s);let offset=days.has(dateKey(d))?0:1,n=0;while(days.has(dateKey(back(offset+n,d))))n++;return n;}
export function bestStreak(s){let best=0,n=0,prev;for(const day of [...activeDays(s)].sort()){const [y,m,d]=day.split("-").map(Number),date=new Date(y,m-1,d);n=prev===dateKey(back(1,date))?n+1:1;best=Math.max(best,n);prev=day}return best;}
export const percent=b=>b.pages?Math.min(100,Math.round(100*b.page/b.pages)):0;
export function safeCover(s){try{const u=new URL(s);return u.protocol==="https:"?u.href:""}catch{return ""}}
export function validState(s){return s?.version===1&&validWelcomeState(s)&&validMoods(s.moods)&&validDashboardLayout(s.dashboardLayout)&&validRituals(s)&&validResetState(s)&&validActivity(s)&&validFitness(s.life?.fitness)&&validCustomExercises(s.customExercises)&&validLifeContext(s.lifeContext)&&validWellbeing(s.wellbeing)&&validOnboarding(s.onboarding)&&(s.palette===undefined||PALETTES.includes(s.palette))&&(s.workspaceName===undefined||(typeof s.workspaceName==="string"&&s.workspaceName.trim().length>0&&s.workspaceName.length<=40))&&Array.isArray(s.books)&&Array.isArray(s.entries)&&Array.isArray(s.sessions)&&Number.isInteger(s.goal)&&s.goal>0&&Number.isInteger(s.yearGoal)&&s.yearGoal>0&&(s.categoryFolders===undefined||(Array.isArray(s.categoryFolders)&&s.categoryFolders.every(f=>f&&typeof f.id==="string"&&f.id.length>0&&f.id.length<=200&&(f.name===null||(typeof f.name==="string"&&f.name.trim().length>0&&f.name.length<=60)))&&new Set(s.categoryFolders.map(f=>f.id)).size===s.categoryFolders.length))&&s.books.every(b=>typeof b.id==="string"&&typeof b.title==="string"&&typeof b.author==="string"&&Number.isInteger(b.pages)&&b.pages>0&&Number.isInteger(b.page)&&b.page>=0&&b.page<=b.pages&&b.status in STATUSES&&(b.coverData===undefined||b.coverData===""||validCoverData(b.coverData)))&&s.entries.every(x=>typeof x.id==="string"&&typeof x.bookId==="string"&&typeof x.chapter==="string"&&typeof x.liked==="string"&&typeof x.why==="string"&&typeof x.critique==="string"&&typeof x.date==="string")&&validGrowth(s)&&validLife(s)&&validModules(s.modules)&&validToday(s.today)&&validVents(s.vents)&&validPersonal(s)&&(s.dayPlans===undefined||s.dayPlans===null||(typeof s.dayPlans==="object"&&!Array.isArray(s.dayPlans)))&&(s.commitments===undefined||s.commitments===null||Array.isArray(s.commitments))&&(s.yearNotes===undefined||s.yearNotes===null||(typeof s.yearNotes==="object"&&!Array.isArray(s.yearNotes)))&&s.sessions.every(x=>typeof x.bookId==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isInteger(x.pages)&&x.pages>0);}
export function recordReading(s,id,page,minutes,chapter,date=dateKey()){const b=s.books.find(x=>x.id===id);if(!b||b.pendingReflection||!Number.isInteger(page)||page<=b.page||page>b.pages)throw Error("Completa la reflexión pendiente o registra una página nueva válida.");const delta=page-b.page,end=page===b.pages;return {...s,books:s.books.map(x=>x.id===id?{...x,page,status:end?"done":"reading",pendingReflection:chapter||end}:x),sessions:[...s.sessions,{id:crypto.randomUUID(),bookId:id,date,pages:delta,minutes:Math.min(1440,Math.max(0,Number(minutes)||0)),goal:s.goal}]};}
export function recordReflection(s,id,values,editing,date=dateKey()){const b=s.books.find(x=>x.id===id);if(!b)throw Error("Libro no encontrado.");const required=["liked","why","critique",...(isSelfHelp(b)?["apply","action"]:[])];const chapter=values.chapter.trim();if(!chapter||required.some(k=>String(values[k]||"").trim().length<12))throw Error("Desarrolla cada respuesta con tus propias palabras.");if(s.entries.some(x=>x.bookId===id&&x.id!==editing&&x.chapter.trim().toLowerCase()===chapter.toLowerCase()))throw Error("Ya existe una reflexión de este capítulo.");const entry={...values,chapter,bookId:id,id:editing||crypto.randomUUID(),date:editing?s.entries.find(x=>x.id===editing)?.date||date:date};return {...s,entries:editing?s.entries.map(x=>x.id===editing?entry:x):[...s.entries,entry],books:editing?s.books:s.books.map(x=>x.id===id?{...x,pendingReflection:false}:x)};}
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
const STARTER_IDS=new Set(["atomic","discipline"]);
export function clearLegacyStarterRatings(state){
 if(!state||!Array.isArray(state.books))return state;
 let changed=false;
 const books=state.books.map(book=>{
  if(!book||!STARTER_IDS.has(book.id)||book.rating!==5||book.page)return book;
  changed=true;return {...book,rating:0};
 });
 return changed?{...state,books}:state;
}
export function rankBookWorks(docs,q){
 const norm=value=>normalizedTitle(value).replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const query=norm(q),tokens=query.split(" ").filter(Boolean),seen=new Set(),editions=new Set();
 const score=d=>{
   const title=norm(d.title),author=norm(d.author_name?.join(" ")),all=title+" "+author;
   if(title===query)return 100;
   if(author===query)return 95;
   if(title.startsWith(query+" "))return 90;
   if(title.includes(query))return 85;
   if(author.includes(query))return 80;
   if(tokens.every(t=>all.split(" ").some(w=>w.startsWith(t))))return 70;
   if(title.startsWith(query)||author.startsWith(query))return 65;
   return tokens.filter(t=>all.includes(t)).length;
 };
 const ranked=docs.filter(d=>isBookWork(d,q)).map((doc,index)=>({doc,index,score:score(doc)})).sort((a,b)=>b.score-a.score||a.index-b.index);
 // Once a strong title/author match exists, omit unrelated keyword-only hits.
 const strong=tokens.length>1&&ranked.some(x=>x.score>=80);
 return ranked.filter(x=>!strong||x.score>=70).map(x=>x.doc).filter(d=>{
     const key=d.key.replace(/^\/works\//,""),author=norm(d.author_name?.[0]),edition=norm(d.title)+"|"+author;
     if(seen.has(key)||(author&&editions.has(edition)))return false;
     seen.add(key);if(author)editions.add(edition);return true;
   });
}
export async function searchBooks(q,signal,fetcher=fetch){
  const url=new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q",q);
  url.searchParams.set("limit","50");
  url.searchParams.set("fields","key,title,subtitle,author_name,first_publish_year,cover_i,number_of_pages_median,subject");
  const response=await fetcher(url,{signal});
  if(!response.ok)throw Error("No se pudo consultar Open Library.");
  const data=await response.json();
  return rankBookWorks(Array.isArray(data.docs)?data.docs:[],q).slice(0,16).map(d=>({
    source:d.key,title:d.title,author:d.author_name?.join(", ")||"",year:d.first_publish_year||"",pages:d.number_of_pages_median||"",
    coverId:d.cover_i||0,
    cover:d.cover_i?coverSource("https://covers.openlibrary.org/b/id/"+d.cover_i+"-L.jpg"):"",
    category:classifySubjects(d.subject)
  }));
}

export const bookCategory=b=>typeof b.category==="string"&&b.category.trim()?b.category:"Otro";
export const isSelfHelp=b=>b.category==="Desarrollo personal"||b.selfHelp===true;
export function classifySubjects(subjects){
 const words=(Array.isArray(subjects)?subjects:[]).filter(s=>typeof s==="string").map(normalizedTitle).join(" | ");
 const rules=[["Desarrollo personal",/\b(self[- ]help|self[- ]improvement|personal (growth|development)|habit formation|self[- ]management|self[- ]discipline|self[- ]actualization|desarrollo personal|autoayuda|superacion personal|productividad|productivity)\b/],["Filosofía",/\b(philosophy|stoicism|filosofia|estoicismo)\b/],["Ficción",/\b(fiction|novels?|fictional|ficcion|novelas?)\b/],["Negocios",/\b(business|entrepreneurship|management|finance|negocios|emprendimiento|finanzas)\b/],["Técnico",/\b(programming|computer science|software|engineering|cybersecurity|programacion|ingenieria|ciberseguridad)\b/],["Psicología",/\b(psychology|psicologia|behavioral science)\b/],["Biografía",/\b(biograph\w*|memoirs?|biograf\w*|memorias)\b/],["Historia",/\b(history|historia|historical studies)\b/],["Ciencia",/\b(science|physics|biology|chemistry|ciencia|fisica|biologia|quimica)\b/],["Arte",/\b(art|design|architecture|arte|diseno|arquitectura)\b/],["No ficción",/\b(non[- ]?fiction|essays?|no ficcion|ensayos)\b/]];
 const clean=words.replace(/\b(non[- ]?fiction|no ficcion)\b/g,"nonfiction");
 return rules.find(([_,rx])=>rx.test(clean))?.[0]||"Otro";
}
export function libraryFolders(state){
 const result=(state.categoryFolders||CATEGORIES.map(id=>({id,name:null}))).map(f=>({...f}));
 const ids=new Set(result.map(f=>f.id));
 for(const book of state.books){const id=bookCategory(book);if(!ids.has(id)){ids.add(id);result.push({id,name:null})}}
 return result;
}
export function folderName(folders,id,t=v=>v){const f=folders.find(x=>x.id===id);return f?.name||t(id)}
const foldName=s=>String(s).trim().normalize("NFKC").toLowerCase();
export function saveFolder(state,{id,name},t=v=>v){
 const clean=String(name||"").trim();
 if(!clean||clean.length>60)throw Error("Escribe un nombre de categoría válido.");
 const folders=libraryFolders(state);
 if(folders.some(f=>f.id!==id&&(foldName(f.name||t(f.id))===foldName(clean)||foldName(f.name||f.id)===foldName(clean))))throw Error("Ya existe una categoría con ese nombre.");
 if(id&&!folders.some(f=>f.id===id))throw Error("Categoría no encontrada.");
 const next=id?folders.map(f=>f.id===id?{...f,name:clean}:f):[...folders,{id:"custom:"+crypto.randomUUID(),name:clean}];
 return {...state,categoryFolders:next};
}
export function filterLibrary(books,{status="all",category="",rating="all",query="",sort="recent"}={},locale="en"){
 const search=normalizedTitle(query.trim());
 const result=books.filter(b=>(status==="all"||b.status===status)&&(!category||bookCategory(b)===category)&&(rating==="all"||Number(b.rating||0)===Number(rating))&&normalizedTitle(b.title+" "+b.author).includes(search));
 const cmp=(a,b)=>String(a||"").localeCompare(String(b||""),locale,{sensitivity:"base"});
 if(sort==="title")return result.sort((a,b)=>cmp(a.title,b.title));
 if(sort==="author")return result.sort((a,b)=>cmp(a.author,b.author)||cmp(a.title,b.title));
 if(sort==="rating")return result.sort((a,b)=>(b.rating||0)-(a.rating||0)||cmp(a.title,b.title));
 if(sort==="year")return result.sort((a,b)=>(Number(b.year)||0)-(Number(a.year)||0)||cmp(a.title,b.title));
 return result.reverse();
}

export function greetingKey(date=new Date()){const h=date.getHours();return h>=5&&h<12?"Buenos días":h>=12&&h<19?"Buenas tardes":"Buenas noches"}
export function firstName(value){return typeof value==="string"?value.trim().split(/\s+/)[0].slice(0,50):""}
export function saveWorkspaceName(state,name){const clean=String(name||"").trim();if(!clean||clean.length>40)throw Error("Escribe un nombre de espacio válido.");return {...state,workspaceName:clean}}

/**
 * Single source for every library counter (sidebar shelves and the
 * "N / M books" header). `scope` is the shelf status of the current view
 * (want/reading/done) or "all"; `visible` is the filtered list on screen.
 * `phase` makes loading and empty states explicit instead of showing stale numbers.
 */
export function getLibraryCounts(books,{visible,scope="all",ready=true}={}){
 const list=Array.isArray(books)?books:[];
 const counts={total:list.length,want:0,reading:0,done:0};
 for(const b of list)if(b&&Object.hasOwn(STATUSES,b.status))counts[b.status]++;
 const scopeTotal=scope&&scope!=="all"&&Object.hasOwn(STATUSES,scope)?counts[scope]:counts.total;
 const shown=Array.isArray(visible)?visible.length:scopeTotal;
 const phase=!ready?"loading":!counts.total?"empty":!scopeTotal?"empty-scope":!shown?"no-match":"ok";
 return {...counts,scopeTotal,visible:shown,phase};
}

/** Describes the active refinements so the header can say why N differs from M. */
export function libraryContext({status="all",category="",rating="all",query="",sort="recent"}={}){
 const parts=[];
 if(status&&status!=="all")parts.push({type:"status",value:status});
 if(category)parts.push({type:"category",value:category});
 if(rating!=="all"&&rating!==undefined&&rating!==null&&rating!=="")parts.push({type:"rating",value:String(rating)});
 if(String(query||"").trim())parts.push({type:"query",value:String(query).trim()});
 return {filtered:parts.length>0,sorted:sort!=="recent",parts};
}


