// Per-book daily reading goal and countdown. Mirrors Core/ReadingPlan.swift in melior-ios:
// additive book fields (planKind, planAmount, planTime) and goalKind/goalMinutes on the account.
export const PLAN_KINDS=["minutes","pages"];
const LIMITS={minutes:240,pages:1000};
export function validPlan(p){
 return !!p&&PLAN_KINDS.includes(p.kind)&&Number.isInteger(p.amount)&&p.amount>=1&&p.amount<=LIMITS[p.kind]&&(!p.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time));
}
export function bookPlan(book){
 const p={kind:book?.planKind,amount:book?.planAmount,time:book?.planTime||""};
 return validPlan(p)?p:null;
}
export function generalPlan(state){
 return state.goalKind==="minutes"&&state.goalMinutes>0?{kind:"minutes",amount:state.goalMinutes,time:""}:{kind:"pages",amount:Math.max(1,state.goal),time:""};
}
export const planFor=(state,book)=>bookPlan(book)||generalPlan(state);
export function saveBookPlan(state,bookId,plan){
 if(!validPlan(plan)||!state.books.some(b=>b.id===bookId))throw Error("invalid plan");
 return {...state,books:state.books.map(b=>b.id===bookId?{...b,planKind:plan.kind,planAmount:plan.amount,planTime:plan.time||""}:b)};
}
// "goal" (pages) stays the number older builds read; a minutes goal lives beside it.
export function saveGeneralPlan(state,{kind,amount}){
 if(!validPlan({kind,amount}))throw Error("invalid plan");
 return {...state,goalKind:kind,[kind==="pages"?"goal":"goalMinutes"]:amount};
}
// Countdown based on an end time, so it stays right after a reload or a sleeping tab.
export const startTimer=(bookId,minutes,now=Date.now())=>({bookId,minutes,end:now+minutes*60000,left:null});
export const remaining=(timer,now=Date.now())=>timer.left??Math.max(0,timer.end-now);
export const pauseTimer=(timer,now=Date.now())=>timer.left!==null?timer:{...timer,left:remaining(timer,now),end:null};
export const resumeTimer=(timer,now=Date.now())=>timer.left===null?timer:{...timer,end:now+timer.left,left:null};
export const clock=ms=>{const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")};
