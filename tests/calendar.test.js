import test from "node:test";
import assert from "node:assert/strict";
import { toBusyBlocks, parseIcsEvents, rescheduleIcs, allowedCaldavHost } from "../lib/calendar.js";

test("busy blocks strip event titles and cap durations", () => {
  const blocks = toBusyBlocks([
    { title: "Confidencial", start: "2026-12-19T16:00:00Z", end: "2026-12-19T17:00:00Z", allDay: false },
    { title: "Todo el día", start: "2026-12-19T00:00:00Z", end: "2026-12-19T23:59:59Z", allDay: true }
  ]);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].length, 2);
  assert.equal(JSON.stringify(blocks).includes("Confidencial"), false);
});

test("ICS parser and rescheduler handle iCloud CalDAV events", () => {
  const sample = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "UID:abc-123",
    "SUMMARY:Reunión familiar",
    "DTSTART:20261219T180000Z",
    "DTEND:20261219T190000Z",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  const events = parseIcsEvents(sample);
  assert.equal(events.length, 1);
  assert.equal(events[0].title, "Reunión familiar");
  const moved = rescheduleIcs(sample, "2026-12-20T18:00:00Z", "2026-12-20T19:00:00Z");
  assert.ok(moved.includes("DTSTART:20261220T180000Z"));
  assert.ok(moved.includes("DTEND:20261220T190000Z"));
});

test("allowedCaldavHost restricts to Apple iCloud HTTPS only", () => {
  assert.equal(allowedCaldavHost("https://caldav.icloud.com/123/calendars/"), true);
  assert.equal(allowedCaldavHost("https://p42-caldav.icloud.com/123/calendars/"), true);
  assert.equal(allowedCaldavHost("http://caldav.icloud.com/"), false);
  assert.equal(allowedCaldavHost("https://evil.example.com/"), false);
});
