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

test("native roadmap explicitly prioritizes iOS and uses recognizable accessible platform glyphs",()=>{
 const ui=source("components/landing.jsx");
 assert.match(ui,/\[ApplePlatformIcon,"Native iOS app"/);
 assert.match(ui,/\[AndroidPlatformIcon,"Native Android app"/);
 assert.match(ui,/Android llegará después de iOS/);
 assert.match(ui,/Android is planned to follow iOS/);
 assert.match(ui,/href="#platforms"[^>]*>(?:(?!<\/a>).)*<ApplePlatformIcon/);
 assert.match(ui,/Ninguna de las apps nativas está disponible todavía/);
});
test("onboarding progress is a fluid (goo-filtered) fill with a reduced-motion fallback",()=>{
 const ui=source("components/onboarding.jsx"),css=source("app/globals.css");
 assert.match(ui,/id="melior-goo"/);
 assert.match(css,/\.onboarding-progress-liquid\{[^}]*filter:url\(#melior-goo\)/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.onboarding-step>\*\{animation:none\}\.onboarding-progress-liquid\{filter:none\}/);
});
