// Additive, version-1-compatible progress data. No migration is required.
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const dateValid=value=>typeof value==="string"&&DAY.test(value)&&!Number.isNaN(Date.parse(value+"T12:00:00Z"))&&new Date(value+"T12:00:00Z").toISOString().slice(0,10)===value;
const nonempty=(value,max=4000)=>typeof value==="string"&&value.trim().length>0&&value.length<=max;
const unique=items=>new Set(items.map(item=>item.id)).size===items.length;
const text=value=>String(value||"").trim();
export const intervals=[1,3,7,14,30];
export const localDay=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export function addDays(day,amount){const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+amount);return d.toISOString().slice(0,10)}
export const actionsOf=s=>s.actions||[];
export const reviewsOf=s=>s.reviews||[];
export const connectionsOf=s=>s.connections||[];
export function validGrowth(s){
 const entries=new Set(s.entries.map(e=>e.id)),books=new Set(s.books.map(b=>b.id));
 const actions=s.actions===undefined?[]:s.actions,reviews=s.reviews===undefined?[]:s.reviews,connections=s.connections===undefined?[]:s.connections;
 return Array.isArray(actions)&&Array.isArray(reviews)&&Array.isArray(connections)
 &&actions.every(a=>a&&nonempty(a.id,200)&&entries.has(a.entryId)&&books.has(a.bookId)&&s.entries.some(e=>e.id===a.entryId&&e.bookId===a.bookId)&&nonempty(a.text)&&dateValid(a.created)&&dateValid(a.due)&&(a.completed===null||dateValid(a.completed))&&(a.evidence===null||nonempty(a.evidence))&&((a.completed===null)===(a.evidence===null)))&&unique(actions)
 &&reviews.every(r=>r&&nonempty(r.id,200)&&entries.has(r.entryId)&&dateValid(r.date)&&nonempty(r.answer)&&[1,2,3].includes(r.confidence))&&unique(reviews)
 &&connections.every(c=>c&&nonempty(c.id,200)&&entries.has(c.from)&&entries.has(c.to)&&c.from!==c.to&&nonempty(c.note))&&unique(connections)&&new Set(connections.map(c=>[c.from,c.to].sort().join("|"))).size===connections.length;
}
export function createAction(s,entryId,description,due,date=localDay()){
 const entry=s.entries.find(e=>e.id===entryId),action=text(description);
 if(!entry||!nonempty(action)||!dateValid(due)||!dateValid(date)||due<date)throw Error("Escribe una acción y elige una fecha válida.");
 if(actionsOf(s).some(a=>a.entryId===entryId&&a.text.toLowerCase()===action.toLowerCase()))throw Error("Esta acción ya existe.");
 return {...s,actions:[...actionsOf(s),{id:crypto.randomUUID(),entryId,bookId:entry.bookId,text:action,created:date,due,completed:null,evidence:null}]};
}
export function completeAction(s,id,evidence,date=localDay()){
 const action=actionsOf(s).find(a=>a.id===id),note=text(evidence);
 if(!action||action.completed||note.length<12||!nonempty(note)||!dateValid(date)||date<action.created)throw Error("Describe cómo aplicaste la idea antes de completar la acción.");
 return {...s,actions:actionsOf(s).map(a=>a.id===id?{...a,completed:date,evidence:note}:a)};
}
export function reviewSchedule(s,entry){
 const history=reviewsOf(s).filter(r=>r.entryId===entry.id).sort((a,b)=>a.date.localeCompare(b.date));
 const last=history.at(-1);
 const base=last?.date||(/^\d{4}-\d{2}-\d{2}$/.test(entry.date)&&dateValid(entry.date)?entry.date:localDay());
 // Low confidence repeats tomorrow. Successful recall increases the interval.
 let stage=0;for(const review of history)stage=review.confidence===1?0:Math.min(intervals.length-1,stage+1);
 return {due:addDays(base,intervals[stage]),history};
}
export function dueReviews(s,date=localDay()){return s.entries.filter(e=>reviewSchedule(s,e).due<=date)}
export function saveReview(s,entryId,answer,confidence,date=localDay()){
 const entry=s.entries.find(e=>e.id===entryId),response=text(answer),score=Number(confidence);
 if(!entry||response.length<12||!nonempty(response)||![1,2,3].includes(score)||!dateValid(date))throw Error("Escribe lo que recuerdas y selecciona tu nivel de confianza.");
 if(reviewSchedule(s,entry).due>date)throw Error("Este repaso aún no está disponible.");
 return {...s,reviews:[...reviewsOf(s),{id:crypto.randomUUID(),entryId,date,answer:response,confidence:score}]};
}
export function connectIdeas(s,from,to,note){
 const body=text(note);
 if(from===to||!s.entries.some(e=>e.id===from)||!s.entries.some(e=>e.id===to)||body.length<12||!nonempty(body))throw Error("Selecciona dos reflexiones y explica su conexión.");
 if(connectionsOf(s).some(c=>(c.from===from&&c.to===to)||(c.from===to&&c.to===from)))throw Error("Estas reflexiones ya están conectadas.");
 return {...s,connections:[...connectionsOf(s),{id:crypto.randomUUID(),from,to,note:body}]};
}
export function removeGrowthForEntries(s,ids){
 const removed=new Set(ids);
 return {...s,actions:actionsOf(s).filter(a=>!removed.has(a.entryId)),reviews:reviewsOf(s).filter(r=>!removed.has(r.entryId)),connections:connectionsOf(s).filter(c=>!removed.has(c.from)&&!removed.has(c.to))};
}
export function goalDays(s){
 const grouped=new Map();
 for(const session of s.sessions){let row=grouped.get(session.date);if(!row){row={pages:0,goal:Number.isInteger(session.goal)&&session.goal>0?session.goal:15};grouped.set(session.date,row)}row.pages+=session.pages}
 return [...grouped.values()].filter(row=>row.pages>=row.goal).length;
}
export function activityCalendar(s,days=35,today=localDay()){
 const totals=new Map();for(const session of s.sessions)totals.set(session.date,(totals.get(session.date)||0)+session.pages);
 return Array.from({length:days},(_,i)=>{const date=addDays(today,i-days+1);return {date,pages:totals.get(date)||0}});
}
export function sessionMinutes(ms){return Math.min(1440,Math.max(0,Math.round(ms/60000)))}
export function quickPage(page,total,delta){return Math.min(total,page+delta)}
export function knowledgeEntries(s,query="",bookId=""){
 const norm=v=>String(v||"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
 return [...s.entries].reverse().filter(e=>{const book=s.books.find(b=>b.id===e.bookId);return (!bookId||e.bookId===bookId)&&norm([book?.title,book?.author,e.chapter,e.liked,e.why,e.critique,e.apply,e.action].join(" ")).includes(norm(query.trim()))});
}
