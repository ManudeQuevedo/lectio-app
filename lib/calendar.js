// Pure calendar helpers (Google Calendar, Microsoft Outlook/365, Apple iCloud CalDAV).
// Privacy rule: only [startISO, endISO] busy intervals (no event titles) are ever
// synced to `lectio_notification_prefs.busy` for calm notification deferral.

export const CALENDAR_PROVIDERS = [
  { id: "google", label: "Google Calendar" },
  { id: "outlook", label: "Outlook / Microsoft 365" },
  { id: "icloud", label: "Apple iCloud (CalDAV)" }
];

export function dayBounds(dateStr = new Date().toISOString().slice(0, 10)) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(y, m - 1, d, 23, 59, 59, 999);
  return { start, end, startIso: start.toISOString(), endIso: end.toISOString() };
}

/**
 * Normalizes events from any provider into a single internal shape.
 */
export function normalizeEvent(provider, raw) {
  if (!raw || !raw.id) return null;
  const start = raw.start || null;
  const end = raw.end || null;
  return {
    id: `${provider}:${raw.id}`,
    eventId: String(raw.id),
    calendarId: raw.calendarId || "primary",
    provider,
    title: String(raw.title || "Sin título").trim().slice(0, 200),
    start,
    end,
    allDay: Boolean(raw.allDay),
    href: raw.href || null,
    etag: raw.etag || null,
    icsRaw: raw.icsRaw || null
  };
}

/**
 * Converts timed calendar events into anonymized [startISO, endISO] busy blocks
 * matching `lectio_notification_prefs.busy` constraints (max 60, <=24h each).
 */
export function toBusyBlocks(events = []) {
  const blocks = [];
  for (const ev of events) {
    if (!ev || ev.allDay || !ev.start || !ev.end) continue;
    const s = Date.parse(ev.start);
    const e = Date.parse(ev.end);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) continue;
    if (e - s > 24 * 3600 * 1000) continue;
    blocks.push([new Date(s).toISOString(), new Date(e).toISOString()]);
    if (blocks.length >= 60) break;
  }
  return blocks;
}

/** Minimal iCalendar (VCALENDAR/VEVENT) parser for Apple iCloud CalDAV responses. */
export function parseIcsDate(value, params = "") {
  const v = String(value || "").trim();
  if (!v) return { iso: null, allDay: false };
  if (/^\d{8}$/.test(v) || params.includes("VALUE=DATE")) {
    const y = v.slice(0, 4), m = v.slice(4, 6), d = v.slice(6, 8);
    return { iso: `${y}-${m}-${d}T00:00:00`, allDay: true };
  }
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (!m) return { iso: null, allDay: false };
  const [, y, mo, d, h, mi, s, z] = m;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}${z ? "Z" : ""}`;
  return { iso: z ? iso : new Date(iso).toISOString(), allDay: false };
}

export function unfoldIcs(ics) {
  return String(ics || "").replace(/\r?\n[ \t]/g, "");
}

export function unescapeIcsText(s) {
  return String(s || "")
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

export function parseIcsEvents(icsText, { href = null, etag = null, calendarId = "icloud" } = {}) {
  const unfolded = unfoldIcs(icsText);
  const blocks = unfolded.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) || [];
  const results = [];
  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    let uid = "", summary = "", dtstart = "", dtstartParams = "", dtend = "", dtendParams = "";
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const keyPart = line.slice(0, idx);
      const val = line.slice(idx + 1);
      const [key, ...rest] = keyPart.split(";");
      const params = rest.join(";");
      const upper = key.toUpperCase();
      if (upper === "UID") uid = val.trim();
      else if (upper === "SUMMARY") summary = unescapeIcsText(val.trim());
      else if (upper === "DTSTART") { dtstart = val.trim(); dtstartParams = params; }
      else if (upper === "DTEND") { dtend = val.trim(); dtendParams = params; }
    }
    if (!uid || !dtstart) continue;
    const s = parseIcsDate(dtstart, dtstartParams);
    const e = dtend ? parseIcsDate(dtend, dtendParams) : { iso: s.iso, allDay: s.allDay };
    results.push(normalizeEvent("icloud", {
      id: uid,
      calendarId,
      title: summary || "Sin título",
      start: s.iso,
      end: e.iso,
      allDay: s.allDay,
      href,
      etag,
      icsRaw: icsText
    }));
  }
  return results.filter(Boolean);
}

export function toIcsUtc(dateOrIso) {
  const d = new Date(dateOrIso);
  if (isNaN(d.getTime())) throw Error("Fecha inválida");
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

/** Replaces DTSTART/DTEND in an existing VEVENT ICS payload for safe rescheduling. */
export function rescheduleIcs(icsText, newStartIso, newEndIso) {
  const s = toIcsUtc(newStartIso);
  const e = toIcsUtc(newEndIso);
  let out = unfoldIcs(icsText);
  if (/^DTSTART[^:]*:.*$/m.test(out)) {
    out = out.replace(/^DTSTART[^:]*:.*$/m, `DTSTART:${s}`);
  }
  if (/^DTEND[^:]*:.*$/m.test(out)) {
    out = out.replace(/^DTEND[^:]*:.*$/m, `DTEND:${e}`);
  }
  return out.replace(/\r?\n/g, "\r\n");
}

export function allowedCaldavHost(urlString) {
  try {
    const u = new URL(urlString);
    return u.protocol === "https:" && (u.hostname === "caldav.icloud.com" || /^p\d{1,3}-caldav\.icloud\.com$/.test(u.hostname));
  } catch {
    return false;
  }
}

export function formatEventTime(ev, locale = "es-MX") {
  if (!ev || ev.allDay || !ev.start) return null;
  const d = new Date(ev.start);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}
