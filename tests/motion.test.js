import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sectionMotionKey,playEntrance,waitForModalExit} from "../lib/motion.js";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("motion keys change only on navigation, not on filters or input",()=>{
 assert.equal(sectionMotionKey("inicio",{query:"one"}),sectionMotionKey("inicio",{query:"two"}));
 assert.notEqual(sectionMotionKey("inicio"),sectionMotionKey("progreso"));
 assert.notEqual(sectionMotionKey("conocimiento",{knowledgeSection:"books"}),sectionMotionKey("conocimiento",{knowledgeSection:"sources"}));
 assert.notEqual(sectionMotionKey("diario",{journalTab:"daily"}),sectionMotionKey("diario",{journalTab:"personal"}));
 assert.notEqual(sectionMotionKey("inicio",{focusActive:true}),sectionMotionKey("inicio"));
});
test("short entrance animation cancels on teardown and motion preference change",()=>{
 let calls=0,cancel=0,listener,removed=false;
 const media={matches:false,addEventListener(name,fn){assert.equal(name,"change");listener=fn},removeEventListener(name,fn){assert.equal(fn,listener);removed=true}};
 const element={animate(frames,options){calls++;assert.equal(frames.at(-1).opacity,1);assert.equal(options.duration,190);assert.equal(options.fill,"none");return {cancel(){cancel++}}}};
 const cleanup=playEntrance(element,{media});
 assert.equal(calls,1);
 media.matches=true;listener();assert.equal(cancel,1);
 cleanup();assert.equal(cancel,2);assert.equal(removed,true);
 playEntrance(element,{media})();assert.equal(calls,1);
 playEntrance(null)();playEntrance({})();
});
test("shared native modals animate on open and respect reduced motion",()=>{
 const css=read("app/globals.css"),modal=read("components/ui/modal.jsx"),app=read("components/lectio.jsx");
 assert.ok(css.includes(".lectio-modal[open]{animation:melior-modal-enter 220ms"));
 assert.ok(css.includes("::backdrop{animation:melior-backdrop-enter"));
 assert.ok(css.includes("animation-name:melior-sheet-enter"));
 assert.ok(css.includes("prefers-reduced-motion:no-preference"));
 assert.ok(modal.includes("el.showModal()"));
 assert.ok(modal.includes('useEntranceMotion(body,contentKey,{kind:"panel",skipInitial:true})'));
 assert.ok(app.includes("useEntranceMotion(mainRef,sectionMotionKey("));
 assert.ok(app.includes("<main ref={mainRef}"));
});

test("modal exit ends once, ignores backdrop, and skips reduced motion",()=>{
 let listener,timeout,calls=0,cleared=0;
 const el={addEventListener(name,fn){assert.equal(name,"animationend");listener=fn},removeEventListener(){}};
 const cleanup=waitForModalExit(el,()=>calls++,{schedule(fn,ms){assert.equal(ms,230);timeout=fn;return 1},unschedule(){cleared++}});
 listener({target:el,animationName:"melior-backdrop-exit",pseudoElement:"::backdrop"});assert.equal(calls,0);
 listener({target:el,animationName:"melior-modal-exit"});assert.equal(calls,1);
 timeout();cleanup();assert.equal(calls,1);assert.ok(cleared>=1);
 waitForModalExit(el,()=>calls++,{media:{matches:true},schedule(){throw Error("must not wait")}})();assert.equal(calls,2);
});
test("all shared modal call sites retain their dialog while exiting",()=>{
 const app=read("components/lectio.jsx"),life=read("components/life.jsx"),personal=read("components/personal.jsx"),modal=read("components/ui/modal.jsx"),css=read("app/globals.css");
 assert.ok(app.includes("<Modal open={Boolean(modal)}"));
 for(const key of ["reset","open===k","edit"])assert.ok(life.includes("<Modal open={"+key+"}"));
 assert.ok(personal.includes("<Modal open={Boolean(kind)}"));
 assert.ok(modal.includes("if(!open&&!present)return null"));
 assert.ok(modal.includes("inert={!active}"));
 assert.ok(css.includes("animation:melior-modal-exit 170ms"));
 assert.ok(css.includes("animation-name:melior-sheet-exit"));
});
