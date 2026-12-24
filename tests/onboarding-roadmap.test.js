import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("onboarding has a single accessible progress indicator and uses fade motion",()=>{
 const ui=source("components/onboarding.jsx"),css=source("app/globals.css");
 assert.equal((ui.match(/role="progressbar"/g)||[]).length,1);
 assert.match(ui,/aria-valuemax=\{TOTAL\}/);assert.match(ui,/const TOTAL=3/);
 assert.match(ui,/animateAuthStep\(viewport.current,content.current,"fade"/);
 assert.match(css,/\.onboarding-dashes i\[data-on=true\]\{[^}]*transition:transform/);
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
 assert.match(source("lib/landing-faq.js"),/Ninguna de las apps nativas está disponible todavía/);
});
test("onboarding progress is a field of dashes that gather as steps advance, with a reduced-motion fallback",()=>{
 const ui=source("components/onboarding.jsx"),css=source("app/globals.css");
 assert.match(ui,/className="onboarding-dashes"/);assert.match(ui,/aria-valuenow=\{step\+1\}/);
 assert.match(css,/\.onboarding-dashes i\[data-on=false\]/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.onboarding-step>\*\{animation:none\}\.onboarding-dashes i\{animation:none!important;transition:none!important\}/);
});

test("first-day flow: intro before setup, three light steps, habit saved, nothing sensitive asked",()=>{
 const ui=source("components/onboarding.jsx"),account=source("components/authenticated-account.jsx");
 for(const heavy of ["LifeContextFields","WellbeingFields","identitySections","struggles:[x"])assert.equal(ui.includes(heavy),false,heavy);
 assert.match(ui,/onComplete\(result,null,\{\},picked\|\|null\)/);
 assert.ok(account.indexOf("completeIntroBeforeSetup")>0&&account.indexOf("<WelcomeIntro")<account.indexOf("<Onboarding"));
 assert.match(account,/welcomeIntro:introOutcome\.current\|\|"skipped"/);
 assert.match(account,/saveHabit\(next,habitFromStarter\(habit,language\)\)/);
});
