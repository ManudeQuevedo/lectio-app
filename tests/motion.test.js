import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sectionMotionKey,playEntrance} from "../lib/motion.js";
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
