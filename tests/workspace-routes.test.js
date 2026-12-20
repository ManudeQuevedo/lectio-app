import test from "node:test";
import assert from "node:assert/strict";
import {viewFromSearch,workspacePath,workspaceTitle,stripAuthQuery} from "../lib/workspace-routes.js";
import {formatLocalDate,monthAbbreviation} from "../lib/dates.js";
import {dashboardLayout} from "../lib/intentional-dashboard.js";
import {seed} from "../lib/reading.js";
import {paletteLabel} from "../lib/onboarding.js";

test("workspace routes keep section history and titles",()=>{
 assert.equal(viewFromSearch("?auth=signin"),"inicio");
 assert.equal(viewFromSearch("?view=conocimiento"),"conocimiento");
 assert.equal(workspacePath("inicio"),"/");
 assert.equal(workspacePath("diario"),"/?view=diario");
 assert.equal(workspaceTitle("actividad","es"),"Bienestar | Melior");
 assert.equal(stripAuthQuery("https://melior.live/?auth=signin&view=diario"),"/?view=diario");
});

test("dates and month labels follow the active language",()=>{
 assert.equal(formatLocalDate("2026-12-20","es"),"20/12/2026");
 assert.match(formatLocalDate("2026-12-20","en"),/12\/20\/2026/);
 assert.equal(monthAbbreviation(0,"es"),"Ene");
 assert.equal(monthAbbreviation(2,"es"),"Mar");
 assert.equal(monthAbbreviation(4,"es"),"May");
 assert.notEqual(monthAbbreviation(2,"es"),monthAbbreviation(4,"es"));
});

test("gamification stays off until the user enables it",()=>{
 assert.equal(dashboardLayout(seed()).showXP,false);
});

test("appearance palettes have Spanish labels",()=>{
 assert.equal(paletteLabel("luminous","es"),"Crecimiento luminoso");
 assert.equal(paletteLabel("jade","en"),"Jade Stillness");
});
