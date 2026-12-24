import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const ui=read("components/landing.jsx");
test("the hero says what Melior is, with one action, in both languages",()=>{
 const hero=ui.slice(ui.indexOf('className="launch-hero'),ui.indexOf('id="how"'));
 assert.match(hero,/<h1>\{s\("The app for picking your habits back up","La app para retomar tus hábitos"\)\}<\/h1>/);
 assert.equal((hero.match(/<a /g)||[]).length,1);
 assert.match(hero,/href="\/beta"/);
 assert.doesNotMatch(hero,/art of becoming|hero-chips/i);
});
test("sections go from how it works to why, safety, privacy and questions",()=>{
 const order=['className="launch-hero','id="how"','<ProductFilm/>','id="what"','className="care-note"','id="security"','id="platforms"','id="questions"','className="landing-cta"'].map(x=>ui.indexOf(x));
 assert.ok(order.every((v,i)=>v>0&&(i===0||v>order[i-1])),order.join());
 const questions=ui.slice(ui.indexOf("const questions=["),ui.indexOf("];",ui.indexOf("const questions=[")));
 assert.equal((questions.match(/^ \[/gm)||[]).length,5);
});
test("the manifesto has its own page and no link points to the old anchor",()=>{
 assert.match(read("app/[locale]/[kind]/page.jsx"),/kind==="manifesto"\?<Manifesto\/>/);
 assert.match(read("components/launch-nav.jsx"),/base\+"\/manifesto"/);
 assert.doesNotMatch(read("components/launch-nav.jsx"),/"why"/);
});
