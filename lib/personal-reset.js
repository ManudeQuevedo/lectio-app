// Optional account-state fields; no new storage or external services.
export const LIFE_COLORS={blue:"#397aa9",gold:"#b88a31",teal:"#148b82",green:"#50825b",lavender:"#8b7bb5",rose:"#ba6d76",slate:"#64748b"};
export const DEFAULT_LIFE_AREAS=[{"id":"work","name":"","es":"Trabajo","en":"Work","color":"blue","archived":false},{"id":"relationships","name":"","es":"Relaciones","en":"Relationships","color":"gold","archived":false},{"id":"personal","name":"","es":"Vida personal","en":"Personal life","color":"teal","archived":false},{"id":"health","name":"","es":"Bienestar","en":"Wellbeing","color":"green","archived":false},{"id":"learning","name":"","es":"Aprendizaje","en":"Learning","color":"lavender","archived":false},{"id":"finances","name":"","es":"Finanzas","en":"Finances","color":"rose","archived":false}];
export const RESET_IDEAS=[{"id":"perspective","phase":"foundation","areaId":"personal","es":"Replantea tu etapa de vida","en":"Reframe your life stage","promptEs":"¿Qué oportunidad tienes hoy que antes no tenías?","promptEn":"What opportunity do you have now that you did not have before?"},{"id":"rest","phase":"foundation","areaId":"health","es":"Cuida tu descanso","en":"Care for your rest","promptEs":"¿Qué pequeño ajuste facilitaría una noche tranquila?","promptEn":"What small change would make your evening calmer?"},{"id":"direction","phase":"foundation","areaId":"personal","es":"Imagina tu futuro","en":"Imagine your future","promptEs":"¿Qué quieres cultivar en los próximos años?","promptEn":"What do you want to cultivate in the coming years?"},{"id":"care","phase":"foundation","areaId":"health","es":"Atiende tu salud","en":"Attend to your health","promptEs":"¿Hay un cuidado preventivo o consulta que quieras organizar?","promptEn":"Is there preventive care or an appointment you want to arrange?"},{"id":"habit","phase":"foundation","areaId":"personal","es":"Aligera un hábito que te desgasta","en":"Ease a draining habit","promptEs":"¿Qué alternativa pequeña y realista puedes probar?","promptEn":"What small, realistic alternative could you try?"},{"id":"movement","phase":"release","areaId":"health","es":"Haz espacio para moverte","en":"Make room for movement","promptEs":"Elige una actividad cómoda o descanso según tus necesidades.","promptEn":"Choose comfortable movement or rest as needed."},{"id":"identity","phase":"release","areaId":"personal","es":"Redefine quién quieres ser","en":"Redefine who you want to be","promptEs":"¿Qué identidad o expectativa ya no te representa?","promptEn":"What identity or expectation no longer represents you?"},{"id":"money","phase":"release","areaId":"finances","es":"Aclara tu situación financiera","en":"Clarify your finances","promptEs":"¿Qué información o compromiso financiero quieres ordenar sin compartir datos sensibles?","promptEn":"What financial commitment or information do you want to organize without sharing sensitive identifiers?"},{"id":"boundary","phase":"release","areaId":"relationships","es":"Practica un límite sano","en":"Practice a healthy boundary","promptEs":"¿Qué obligación puedes renegociar sin descuidar a otros?","promptEn":"What obligation could you renegotiate without neglecting others?"},{"id":"approval","phase":"release","areaId":"relationships","es":"Actúa desde tus valores","en":"Act from your values","promptEs":"¿Qué decisión puedes tomar con respeto, sin depender de aprobación?","promptEn":"What respectful decision can you make without depending on approval?"},{"id":"skill","phase":"build","areaId":"learning","es":"Abre una posibilidad con una habilidad","en":"Open a possibility through a skill","promptEs":"¿Qué aprendizaje te interesa y cuál sería el primer paso?","promptEn":"What skill interests you and what is the first small step?"},{"id":"morning","phase":"build","areaId":"personal","es":"Reserva un momento propio","en":"Reserve a moment for yourself","promptEs":"¿Qué pequeño ritual cabe en tu día real?","promptEn":"What small ritual fits your actual day?"},{"id":"mentor","phase":"build","areaId":"relationships","es":"Busca una perspectiva humana","en":"Seek a human perspective","promptEs":"¿Con quién podrías conversar para aprender de su experiencia?","promptEn":"Who could you talk to and learn from?"},{"id":"experiment","phase":"build","areaId":"work","es":"Prueba algo diferente","en":"Try something different","promptEs":"¿Qué acción segura y pequeña puedes intentar esta semana?","promptEn":"What safe, small action could you try this week?"},{"id":"patience","phase":"build","areaId":"personal","es":"Reconoce lo que estás construyendo","en":"Recognize what you are building","promptEs":"¿Qué avance, incluso pequeño, merece ser reconocido?","promptEn":"What progress, even a small step, deserves recognition?"}];
export const RESET_PHASES=[{id:"foundation",es:"Recupera estabilidad",en:"Find stability"},{id:"release",es:"Abre espacio",en:"Make space"},{id:"build",es:"Construye tu dirección",en:"Build your direction"}];
export const lifeAreasOf=state=>state.lifeAreas??DEFAULT_LIFE_AREAS;
export const resetOf=state=>state.personalReset??{intention:"",actions:[]};
const clean=(x,max)=>typeof x==="string"?x.trim().slice(0,max):"";
const str=(x,max)=>typeof x==="string"&&x.length<=max;
const dayValid=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
export const areaLabel=(area,lang)=>area?.name||area?.[lang==="es"?"es":"en"]||"";
export function validResetState(state){
 const areas=lifeAreasOf(state),plan=resetOf(state);
 if(!Array.isArray(areas)||areas.length>40||!areas.every(a=>a&&str(a.id,100)&&a.id&&str(a.name,60)&&str(a.es,60)&&str(a.en,60)&&(a.name||a.es&&a.en)&&Object.hasOwn(LIFE_COLORS,a.color)&&typeof a.archived==="boolean")||new Set(areas.map(a=>a.id)).size!==areas.length)return false;
 if(!plan||!str(plan.intention,300)||!Array.isArray(plan.actions)||plan.actions.length>250)return false;
 return new Set(plan.actions.map(a=>a?.id)).size===plan.actions.length&&plan.actions.filter(a=>a?.status==="active").length<=3&&plan.actions.every(a=>a&&str(a.id,100)&&a.id&&str(a.title,140)&&a.title&&str(a.why,300)&&str(a.step,300)&&a.step&&str(a.reflection,600)&&["active","paused","done"].includes(a.status)&&RESET_PHASES.some(p=>p.id===a.phase)&&areas.some(x=>x.id===a.areaId)&&(a.day===""||dayValid(a.day))&&(a.completedAt===""||dayValid(a.completedAt)));
}
export function saveLifeArea(state,{id,name,color,archived=false}){
 const areas=lifeAreasOf(state),prior=areas.find(a=>a.id===id),label=clean(name,60);
 if((!label&&!prior)||!Object.hasOwn(LIFE_COLORS,color)||(!prior&&areas.length>=40))throw Error("invalid_area");
 if(areas.some(a=>a.id!==id&&[a.name,a.es,a.en].some(n=>n&&n.toLowerCase()===label.toLowerCase())))throw Error("duplicate_area");
 const area={id:prior?.id||crypto.randomUUID(),name:label,es:prior?.es||"",en:prior?.en||"",color,archived:Boolean(archived)};
 return {...state,lifeAreas:prior?areas.map(a=>a.id===id?area:a):[...areas,area]};
}
export function saveResetIntention(state,intention){return {...state,personalReset:{...resetOf(state),intention:clean(intention,300)}}}
export function saveResetAction(state,values){
 const plan=resetOf(state),prior=plan.actions.find(a=>a.id===values.id),title=clean(values.title,140),step=clean(values.step,300),day=values.day||"",status=prior?.status||"active";
 if(!title||!step||!RESET_PHASES.some(p=>p.id===values.phase)||!lifeAreasOf(state).some(a=>a.id===values.areaId&&(!a.archived||a.id===prior?.areaId))||(day&&!dayValid(day)))throw Error("invalid_action");
 if(!prior&&(plan.actions.length>=250||plan.actions.filter(a=>a.status==="active").length>=3))throw Error("focus_limit");
 const action={id:prior?.id||crypto.randomUUID(),title,step,why:clean(values.why,300),phase:values.phase,areaId:values.areaId,day,status,reflection:prior?.reflection||"",completedAt:prior?.completedAt||""};
 return {...state,personalReset:{...plan,actions:prior?plan.actions.map(a=>a.id===action.id?action:a):[...plan.actions,action]}};
}
export function transitionResetAction(state,id,status,day,reflection=""){
 const plan=resetOf(state),a=plan.actions.find(x=>x.id===id);
 if(!a||!["active","paused","done"].includes(status)||!dayValid(day))throw Error("invalid_action");
 if(status==="active"&&a.status!=="active"&&plan.actions.filter(x=>x.status==="active").length>=3)throw Error("focus_limit");
 return {...state,personalReset:{...plan,actions:plan.actions.map(x=>x.id===id?{...x,status,completedAt:status==="done"?day:"",reflection:status==="done"?clean(reflection,600):x.reflection}:x)}};
}
// Keep the user in control: an explicit action schedules a local calendar item, never a remote event.
export function scheduleResetAction(state,id,day){
 const a=resetOf(state).actions.find(x=>x.id===id);
 if(!a||a.status!=="active"||!dayValid(day)||!lifeAreasOf(state).some(x=>x.id===a.areaId&&!x.archived))throw Error("invalid_action");
 const dayPlans=state.dayPlans||{},itemId="reset:"+id;
 const all=Object.entries(dayPlans).find(([,items])=>Array.isArray(items)&&items.some(i=>i.id===itemId));
 if(all){throw Error("already_scheduled")}
 const item={id:itemId,resetActionId:id,lifeAreaId:a.areaId,eventId:null,calendarId:null,provider:"manual",title:a.step,start:null,end:null,allDay:true,decision:"pending",delegateTo:"",rescheduledTo:"",note:""};
 const next=saveResetAction(state,{...a,day});
 return {...next,dayPlans:{...dayPlans,[day]:[...(dayPlans[day]||[]),item]}};
}
