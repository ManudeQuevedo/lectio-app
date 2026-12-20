import test from "node:test";
import assert from "node:assert/strict";
import { seed, validState } from "../lib/reading.js";
import {
  saveProfile,
  needsOnboarding,
  suggestedAreas,
  mergeDayEvents,
  addManualDayItem,
  updateDayItem,
  saveCommitment,
  addCommitmentCheckin,
  computeYearRecap,
  saveYearNote
} from "../lib/life-growth.js";

test("onboarding marital status persists and suggests relevant areas", () => {
  let s = seed();
  assert.equal(needsOnboarding(s), true);
  s = saveProfile(s, { maritalStatus: "married", hasChildren: true });
  assert.equal(needsOnboarding(s), false);
  assert.equal(validState(s), true);
  assert.ok(suggestedAreas("married").includes("partner"));
  assert.ok(suggestedAreas("single").includes("personal"));
  assert.throws(() => saveProfile(s, { maritalStatus: "invalid" }));
});

test("daily triage merges calendar events without losing user decisions", () => {
  let s = seed();
  const day = "2026-12-19";
  s = addManualDayItem(s, day, { title: "Llamar a mamá" });
  const existing = s.dayPlans[day];
  const merged = mergeDayEvents(existing, [
    { id: "google:1", eventId: "1", provider: "google", title: "Junta de equipo", start: "2026-12-19T16:00:00Z", end: "2026-12-19T17:00:00Z" }
  ]);
  assert.equal(merged.length, 2);
  s = { ...s, dayPlans: { [day]: merged } };
  s = updateDayItem(s, day, "google:1", { decision: "delegate", delegateTo: "Ana" });
  const refreshed = mergeDayEvents(s.dayPlans[day], [
    { id: "google:1", eventId: "1", provider: "google", title: "Junta de equipo", start: "2026-12-19T16:00:00Z", end: "2026-12-19T17:00:00Z" }
  ]);
  assert.equal(refreshed.find(x => x.id === "google:1").decision, "delegate");
  assert.equal(refreshed.find(x => x.id === "google:1").delegateTo, "Ana");
});

test("thoughtful commitments enforce realistic limits and compute year recap", () => {
  let s = seed();
  s = saveCommitment(s, {
    area: "partner",
    title: "Cenar sin teléfono los viernes",
    why: "Quiero estar realmente presente y escuchar mejor.",
    smallStep: "Dejar el teléfono en otra habitación durante 45 minutos."
  });
  const cid = s.commitments[0].id;
  s = addCommitmentCheckin(s, cid, { feeling: "growing", reflection: "Fue una gran noche, platicamos mucho." });
  s = {
    ...s,
    sessions: [
      { id: "s1", bookId: "atomic", date: "2026-02-01", pages: 20, minutes: 30 },
      { id: "s2", bookId: "atomic", date: "2026-09-01", pages: 40, minutes: 50 }
    ]
  };
  s = saveYearNote(s, 2026, { gratitude: "Agradezco la salud de mi familia." });
  const recap = computeYearRecap(s, 2026);
  assert.equal(recap.pages, 60);
  assert.equal(recap.activeDays, 2);
  assert.equal(recap.note.gratitude, "Agradezco la salud de mi familia.");
  assert.ok(recap.improved.some(i => i.key === "momentum_up"));
});
