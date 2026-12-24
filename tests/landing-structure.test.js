import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const ui=read("components/landing.jsx");
test("the hero says what Melior is, with one action, in both languages",()=>{
 const hero=ui.slice(ui.indexOf('className="launch-hero'),ui.indexOf('id="who"'));
 assert.match(hero,/<h1>\{s\("Pick your habits back up when life gets in the way","Retoma tus hábitos cuando la vida se atraviesa"\)\}<\/h1>/);
 assert.equal((hero.match(/<a /g)||[]).length,1);
 assert.match(hero,/href="\/beta"/);
 assert.doesNotMatch(hero,/art of becoming|hero-chips/i);
});
test("sections go from who it is for to how it works to why, safety, privacy, with the FAQ on its own page",()=>{
 const order=['className="launch-hero','id="who"','id="how"','<ProductFilm/>','id="what"','className="care-note"','id="security"','id="platforms"','className="landing-cta"'].map(x=>ui.indexOf(x));
 assert.ok(order.every((v,i)=>v>0&&(i===0||v>order[i-1])),order.join());
 assert.doesNotMatch(ui,/id="questions"|landing-faq-item/);
 assert.match(ui,/href=\{"\/"\+language\+"\/faq"\}/);
});
test("the FAQ covers each topic and is linked from the footer's legal column",async()=>{
 const {FAQ_TOPICS}=await import("../lib/faq.js");
 assert.deepEqual(FAQ_TOPICS.map(t=>t.id),["about","account","billing","security","data"]);
 for(const topic of FAQ_TOPICS)for(const q of topic.questions)assert.ok(q.length===4&&q.every(Boolean),q[0]);
 assert.match(read("components/launch-nav.jsx"),/base\+"\/faq"/);
 assert.match(read("app/[locale]/[kind]/page.jsx"),/kind==="faq"/);
});
test("the manifesto has its own page and no link points to the old anchor",()=>{
 assert.match(read("app/[locale]/[kind]/page.jsx"),/kind==="manifesto"\?<Manifesto\/>/);
 assert.match(read("components/launch-nav.jsx"),/base\+"\/manifesto"/);
 assert.doesNotMatch(read("components/launch-nav.jsx"),/"why"/);
});
test("the first screen and the next section say who Melior is for, in both languages",()=>{
 assert.match(ui,/Elige uno pequeño\. Si lo dejas, vuelves sin empezar de cero\./);
 assert.match(ui,/Choose a small one\. If you stop, come back without starting over\./);
 assert.match(ui,/¿Es para ti\?/);
 assert.match(ui,/Probablemente no es para ti/);
});
test("the pile of pending things is decorative and rests behind one habit without motion",()=>{
 assert.match(ui,/<ul className="hero-pile" aria-hidden="true">/);
 assert.match(ui,/Empieza con uno\. Lo demás puede esperar\./);
 assert.match(ui,/Start with just one\. The rest can wait\./);
 const css=read("app/globals.css");
 assert.match(css,/\.hero-pile li\{[^}]*opacity:\.5/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\n \.landing-page \*[^}]*animation:none!important/);
});
test("price and response time show with the access buttons, and the sample shows how to pick a habit back up",()=>{
 assert.equal((ui.match(/s\(\.\.\.PRICE_NOTE\)/g)||[]).length,2);
 assert.equal((ui.match(/s\(\.\.\.RESPONSE_NOTE\)/g)||[]).length,2);
 for(const text of ["Descansar hoy","¿Qué se interpuso?","Leer un párrafo"])assert.ok(ui.includes(text),text);
 // Each reason leads to its own answer, in the sample and in the app.
 for(const next of ['go("easier",true)','go("energy")','go("forgot")'])assert.ok(ui.includes(next),next);
 const app=read("components/life.jsx");
 // The app offers one dropdown, with its own follow-up for each of these.
 for(const cause of ["time","energy","distraction"])assert.ok(app.includes('==="'+cause+'"')||app.includes('"'+cause+'"'),cause);
 assert.match(app,/<Select value=\{cause\}/);
});
test("step 3 is a working sample of the real restart form, in both languages, that saves nothing",()=>{
 const demo=read("components/restart-demo.jsx"),app=read("components/life.jsx");
 assert.match(ui,/<RestartDemo s=\{s\}\/>/);
 for(const text of ["¿Qué se interpuso?","Un pequeño paso en la próxima oportunidad","Guardar regreso"])assert.ok(demo.includes(text)&&app.includes(text),text);
 assert.doesNotMatch(demo,/fetch\(|localStorage|sessionStorage/);
});
test("the reasons shown on the landing exist in the app, and old copies can still read them",async()=>{
 const {CAUSES,FEELINGS,emptyLife,saveHabit,markHabit,validLife,lifeStats}=await import("../lib/life.js");
 const demo=read("components/restart-demo.jsx"),app=read("components/life.jsx");
// "anger" stays readable in old records but is no longer offered on its own.
 for(const id of FEELINGS.filter(x=>x!=="anger")){const label=app.match(new RegExp(id+':\\["[^"]+","([^"]+)"\\]'))?.[1];assert.ok(label&&demo.includes(label),id)}
 const date="2026-12-20",state=saveHabit({life:emptyLife()},{title:"Leer",minimum:"Una página"},date);
 const next=markHabit(state,state.life.habits[0].id,"missed",{cause:"grief",next:"Abrir el libro"},date),log=next.life.logs[0];
 assert.equal(log.feeling,"grief");assert.ok(CAUSES.includes(log.cause));assert.ok(validLife(next.life));
 assert.deepEqual(lifeStats(next,date,30).causes,{});
});
test("grief, loneliness and feeling lost are never framed as a failure",async()=>{
 const {SENSITIVE,SENSITIVE_COPY,ownStep}=await import("../lib/restart.js");
 const {emptyLife,saveHabit,markHabit,lifeStats,stumbles}=await import("../lib/life.js");
 for(const id of SENSITIVE)for(const text of SENSITIVE_COPY[id])assert.doesNotMatch(text,/fail|guilt|control|fall|culpa|depend/i);
 const state=saveHabit({life:emptyLife()},{title:"Leer",minimum:"Una página"},"2026-12-19"),id=state.life.habits[0].id;
 const next=markHabit(state,id,"rest",{cause:"grief"},"2026-12-20");
 assert.equal(next.life.logs[0].feeling,"grief");
 assert.equal(stumbles(next.life.habits[0],next.life.logs,"2026-12-20").length,0);
 assert.deepEqual(lifeStats(next,"2026-12-20",30).causes,{});
 assert.equal(ownStep({status:"missed",next:"Abrir el libro"}),"Abrir el libro");
 assert.equal(ownStep({status:"missed",next:"Aviso a las 08:00"}),"");
 assert.equal(ownStep({status:"missed",next:"Versión corta: Una página"}),"");
});
