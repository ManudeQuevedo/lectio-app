// Subscription rules. Pure and provider-agnostic; billing stays off until the beta ends. See docs/billing.md.
export const FREE_MONTHS=6;
// MXN cents per month, by where it was bought. One subscription covers every platform.
export const PRICES={stripe:{beta:7900,regular:9900},apple:{beta:9900,regular:12900}};
const PAYING=["active","trialing","past_due"]; // past_due: Stripe is still retrying the charge
const DAY=86400000;

/** null unless billing is switched on with a valid end-of-beta date. */
export function launchDate(env=process.env){
 if(env.MELIOR_BILLING_ENABLED!=="true")return null;
 const value=env.MELIOR_BILLING_LAUNCH_DATE||"";
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const date=new Date(value+"T00:00:00Z");
 return Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==value?null:date;
}
export function addMonths(date,months){
 const d=new Date(date),day=d.getUTCDate();
 d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+months);
 d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));
 return d;
}
export const isBetaUser=(createdAt,launch)=>new Date(createdAt)<launch;
/** Beta users: 6 months from sign-up, and never charged before the beta ends. Others: none. */
export function freeUntil(createdAt,launch){
 if(!isBetaUser(createdAt,launch))return null;
 const end=addMonths(createdAt,FREE_MONTHS);
 return end>launch?end:launch;
}
/** The beta price is kept while subscribed; once a subscription ends, the next one is regular. */
export function planFor({createdAt,launch,subscription}){
 if(!isBetaUser(createdAt,launch))return "regular";
 return subscription&&(subscription.plan==="regular"||subscription.status==="canceled")?"regular":"beta";
}
/** What an account may do now. Reading and exporting your own data is never taken away. */
export function entitlement({createdAt,subscription=null,launch,now=new Date()}){
 const open={canRead:true,canExport:true};
 if(!launch)return {...open,canWrite:true,reason:"beta"};
 if(subscription&&PAYING.includes(subscription.status))return {...open,canWrite:true,reason:"subscribed",provider:subscription.provider};
 // A canceled subscription stays usable until the period already paid for ends.
 if(subscription?.current_period_end&&new Date(subscription.current_period_end)>now)return {...open,canWrite:true,reason:"paid_period",provider:subscription.provider};
 const free=freeUntil(createdAt,launch);
 if(now<launch)return {...open,canWrite:true,reason:"beta"};
 if(free&&now<free)return {...open,canWrite:true,reason:"free_months",daysLeft:Math.ceil((free-now)/DAY)};
 return {...open,canWrite:false,reason:"lapsed"};
}
export const hasOpenSubscription=subscription=>Boolean(subscription&&[...PAYING,"unpaid","paused"].includes(subscription.status));
