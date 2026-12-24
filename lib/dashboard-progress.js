import {addDays,localDay} from "./growth.js";
import {lifeOf,didHabit,comebacks,reflectionOf} from "./life.js";

export const dashboardPeriods={7:1,30:5,180:30};
export const dashboardMetrics=["reading","habits","setbacks","learning","gratitude","returns"];
const empty=()=>Object.fromEntries(dashboardMetrics.map(k=>[k,0]));

// Compare equally long rolling periods, inclusive of today; no inferred failures.
export function dashboardProgress(state,today=localDay(),period=7){
 const step=dashboardPeriods[period];
 if(!step)throw new RangeError("Unsupported dashboard period");
 const start=addDays(today,1-period),previousStart=addDays(start,-period);
 const buckets=Array.from({length:period/step},(_,i)=>({start:addDays(start,i*step),end:addDays(start,(i+1)*step-1),...empty()}));
 const total=empty(),previous=empty(),life=lifeOf(state);
 function add(date,key,value=1){
  if(typeof date!=="string"||!Number.isFinite(value)||value<=0||date<previousStart||date>today)return;
  if(date<start){previous[key]+=value;return;}
  const bucket=buckets.find(b=>b.start<=date&&date<=b.end);
  if(bucket){bucket[key]+=value;total[key]+=value;}
 }
 for(const x of state.sessions||[])add(x.date,"reading",x.pages);
 const back=comebacks(state,today);
 for(const x of life.logs){
  if(didHabit(x)){add(x.date,"habits");if(x.returned||back.has(x.habitId+"|"+x.date))add(x.date,"returns");}
  if(reflectionOf(x))add(x.date,"setbacks");
 }
 for(const x of [...(state.entries||[]),...(state.reviews||[]),...life.sources,...life.sourceReviews])add(x.date,"learning");
 for(const x of life.days)if(x.gratitude.length)add(x.date,"gratitude");
 return {start,end:today,previousStart,previousEnd:addDays(start,-1),buckets,total,previous,delta:Object.fromEntries(dashboardMetrics.map(k=>[k,total[k]-previous[k]]))};
}
