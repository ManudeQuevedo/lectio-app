// Optional sections. Off for a new account; an account that already has records in one keeps it
// until the person turns it off. Turning a section off never deletes anything.
export const MODULES=["reading","wellbeing","rituals","agenda"];
const some=x=>Array.isArray(x)?x.length>0:Boolean(x&&typeof x==="object"&&Object.values(x).some(some));
const used={
 reading:s=>some(s.books)||some(s.entries)||some(s.life?.sources),
 wellbeing:s=>some(s.activity)||Boolean(s.wellbeing?.enabled)||some(s.wellbeing?.meals)||some(s.wellbeing?.medications)||Object.keys(s.life?.fitness?.daily_logs||{}).length>0||some(s.life?.fitness?.body_metrics),
 rituals:s=>some(s.rituals?.items),
 agenda:s=>some(s.dayPlans)
};
export const moduleOn=(s,key)=>typeof s.modules?.[key]==="boolean"?s.modules[key]:used[key](s);
export const validModules=m=>m===undefined||Boolean(m&&typeof m==="object"&&!Array.isArray(m)&&Object.entries(m).every(([k,v])=>MODULES.includes(k)&&typeof v==="boolean"));
export function saveModule(s,key,on){
 if(!MODULES.includes(key))throw Error("invalid module");
 return {...s,modules:{...s.modules,[key]:Boolean(on)}};
}
