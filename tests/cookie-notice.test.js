import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("the phone cookie notice is compact and keeps every choice",()=>{
 const ui=read("components/cookie-notice.jsx"),notice=ui.slice(ui.indexOf("<aside"),ui.indexOf("</aside>"));
 assert.equal((notice.match(/<button /g)||[]).length,3);
 assert.equal((notice.match(/className="privacy-choice"/g)||[]).length,2);
 assert.match(notice,/Solo necesarias/);
 assert.match(notice,/href="\/privacy"/);
 assert.match(read("app/globals.css"),/@media\(max-width:640px\)\{\s*\.cookie-notice\{[^}]*bottom:calc\(72px/);
});
