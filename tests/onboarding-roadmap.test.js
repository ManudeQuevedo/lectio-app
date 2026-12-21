import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("onboarding has a single accessible progress indicator and uses fade motion",()=>{
 const ui=source("components/onboarding.jsx"),css=source("app/globals.css");
 assert.equal((ui.match(/role="progressbar"/g)||[]).length,1);
 assert.match(ui,/aria-valuemax=\{8\}/);
 assert.match(ui,/animateAuthStep\(viewport.current,content.current,"fade"/);
 assert.match(css,/\.onboarding-progress-liquid\{[^}]*transition:width/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.onboarding-card[^}]*animation:none/);
});
test("native platform announcements distinguish present beta from work in development and plans",()=>{
 const ui=source("components/landing.jsx");
 assert.match(ui,/"Web & PWA","Web y PWA","Available in beta","Disponible en beta"/);
 assert.match(ui,/"Native iOS app","App nativa para iOS","In development","En desarrollo"/);
 assert.match(ui,/"Native Android app","App nativa para Android","Planned","Planeada"/);
});
