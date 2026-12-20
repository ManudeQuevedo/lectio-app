"use client";
import { dayBounds, normalizeEvent, toBusyBlocks } from "./calendar";

const STORE_KEY = "lectio-calendar-connections-v1";

export function loadConnections() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

export function saveConnection(provider, data) {
  const all = loadConnections();
  if (!data) delete all[provider];
  else all[provider] = { ...data, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  } catch {}
  return all;
}

/** Google Calendar API (requires OAuth access token with calendar.events scope). */
export async function fetchGoogleEvents(accessToken, dateStr) {
  const { startIso, endIso } = dayBounds(dateStr);
  const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
  url.searchParams.set("timeMin", startIso);
  url.searchParams.set("timeMax", endIso);
  url.searchParams.set("singleEvents", "true");
  url.searchParams.set("orderBy", "startTime");
  url.searchParams.set("maxResults", "50");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw Error(res.status === 401 ? "Tu sesión de Google Calendar expiró. Vuelve a conectarlo." : "No se pudieron leer eventos de Google Calendar.");
  const data = await res.json();
  return (data.items || [])
    .filter(e => e.status !== "cancelled")
    .map(e =>
      normalizeEvent("google", {
        id: e.id,
        calendarId: "primary",
        title: e.summary || "Sin título",
        start: e.start?.dateTime || (e.start?.date ? `${e.start.date}T00:00:00` : null),
        end: e.end?.dateTime || (e.end?.date ? `${e.end.date}T23:59:59` : null),
        allDay: Boolean(e.start?.date && !e.start?.dateTime)
      })
    )
    .filter(Boolean);
}

export async function rescheduleGoogleEvent(accessToken, event, newStartIso, newEndIso) {
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(event.calendarId || "primary")}/events/${encodeURIComponent(event.eventId)}`;
  const body = event.allDay
    ? { start: { date: newStartIso.slice(0, 10) }, end: { date: newEndIso.slice(0, 10) } }
    : { start: { dateTime: newStartIso }, end: { dateTime: newEndIso } };
  const res = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw Error("No se pudo reprogramar el evento en Google Calendar.");
  return true;
}

/** Microsoft Graph / Outlook 365 API (requires OAuth token with Calendars.ReadWrite). */
export async function fetchOutlookEvents(accessToken, dateStr) {
  const { startIso, endIso } = dayBounds(dateStr);
  const url = new URL("https://graph.microsoft.com/v1.0/me/calendarView");
  url.searchParams.set("startDateTime", startIso);
  url.searchParams.set("endDateTime", endIso);
  url.searchParams.set("$top", "50");
  url.searchParams.set("$orderby", "start/dateTime");
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Prefer: `outlook.timezone="${Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"}"`
    }
  });
  if (!res.ok) throw Error(res.status === 401 ? "Tu sesión de Outlook expiró. Vuelve a conectarlo." : "No se pudieron leer eventos de Outlook.");
  const data = await res.json();
  return (data.value || [])
    .filter(e => !e.isCancelled)
    .map(e =>
      normalizeEvent("outlook", {
        id: e.id,
        calendarId: "primary",
        title: e.subject || "Sin título",
        start: e.start?.dateTime ? (e.isAllDay ? e.start.dateTime.slice(0, 10) + "T00:00:00" : new Date(e.start.dateTime).toISOString()) : null,
        end: e.end?.dateTime ? (e.isAllDay ? e.end.dateTime.slice(0, 10) + "T23:59:59" : new Date(e.end.dateTime).toISOString()) : null,
        allDay: Boolean(e.isAllDay)
      })
    )
    .filter(Boolean);
}

export async function rescheduleOutlookEvent(accessToken, event, newStartIso, newEndIso) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const url = `https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(event.eventId)}`;
  const body = event.allDay
    ? { start: { dateTime: newStartIso.slice(0, 10) + "T00:00:00", timeZone: tz }, end: { dateTime: newEndIso.slice(0, 10) + "T00:00:00", timeZone: tz } }
    : { start: { dateTime: newStartIso, timeZone: tz }, end: { dateTime: newEndIso, timeZone: tz } };
  const res = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw Error("No se pudo reprogramar el evento en Outlook.");
  return true;
}

/** Apple iCloud CalDAV via stateless server proxy. */
export async function fetchIcloudEvents({ appleId, appPassword }, dateStr) {
  const { startIso, endIso } = dayBounds(dateStr);
  const res = await fetch("/api/calendar/icloud", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "list", appleId, appPassword, startIso, endIso })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(data.error || "No se pudo conectar con iCloud.");
  return Array.isArray(data.events) ? data.events : [];
}

export async function rescheduleIcloudEvent({ appleId, appPassword }, event, newStartIso, newEndIso) {
  const res = await fetch("/api/calendar/icloud", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "reschedule",
      appleId,
      appPassword,
      href: event.href,
      etag: event.etag,
      icsRaw: event.icsRaw,
      newStartIso,
      newEndIso
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(data.error || "No se pudo reprogramar en iCloud.");
  return data;
}

/** Syncs ONLY anonymized [start, end] busy blocks to Supabase for calm notifications. */
export async function syncBusyBlocks(client, userId, events) {
  if (!client || !userId) return;
  const busy = toBusyBlocks(events);
  await client.from("lectio_notification_prefs").upsert({ user_id: userId, busy }, { onConflict: "user_id" });
}

/** Fetches events across all connected providers for `dateStr`. */
export async function fetchAllCalendarEvents(connections, dateStr) {
  const tasks = [];
  const errors = [];
  if (connections.google?.accessToken) {
    tasks.push(fetchGoogleEvents(connections.google.accessToken, dateStr).catch(e => { errors.push({ provider: "google", message: e.message }); return []; }));
  }
  if (connections.outlook?.accessToken) {
    tasks.push(fetchOutlookEvents(connections.outlook.accessToken, dateStr).catch(e => { errors.push({ provider: "outlook", message: e.message }); return []; }));
  }
  if (connections.icloud?.appleId && connections.icloud?.appPassword) {
    tasks.push(fetchIcloudEvents(connections.icloud, dateStr).catch(e => { errors.push({ provider: "icloud", message: e.message }); return []; }));
  }
  const chunks = await Promise.all(tasks);
  const events = chunks.flat().sort((a, b) => String(a.start || "9999").localeCompare(String(b.start || "9999")));
  return { events, errors };
}

/** Writes a rescheduled date/time back to the originating provider. */
export async function rescheduleRemoteEvent(connections, event, newDateStr, newTimeStr = null) {
  if (!event?.provider || event.provider === "manual") return { ok: true, localOnly: true };
  let durationMs = 3600000;
  if (event.start && event.end) {
    const diff = Date.parse(event.end) - Date.parse(event.start);
    if (Number.isFinite(diff) && diff > 0) durationMs = diff;
  }
  const timePart = newTimeStr && /^\d{2}:\d{2}$/.test(newTimeStr)
    ? newTimeStr
    : event.start && !event.allDay
      ? `${String(new Date(event.start).getHours()).padStart(2, "0")}:${String(new Date(event.start).getMinutes()).padStart(2, "0")}`
      : "09:00";
  const newStart = event.allDay ? new Date(`${newDateStr}T00:00:00`) : new Date(`${newDateStr}T${timePart}:00`);
  const newEnd = event.allDay ? new Date(`${newDateStr}T23:59:59`) : new Date(newStart.getTime() + durationMs);
  const newStartIso = newStart.toISOString();
  const newEndIso = newEnd.toISOString();

  if (event.provider === "google") {
    if (!connections.google?.accessToken) throw Error("Conecta Google Calendar primero.");
    await rescheduleGoogleEvent(connections.google.accessToken, event, newStartIso, newEndIso);
    return { ok: true, start: newStartIso, end: newEndIso };
  }
  if (event.provider === "outlook") {
    if (!connections.outlook?.accessToken) throw Error("Conecta Outlook primero.");
    await rescheduleOutlookEvent(connections.outlook.accessToken, event, newStartIso, newEndIso);
    return { ok: true, start: newStartIso, end: newEndIso };
  }
  if (event.provider === "icloud") {
    if (!connections.icloud?.appleId || !connections.icloud?.appPassword) throw Error("Conecta Apple iCloud primero.");
    const updated = await rescheduleIcloudEvent(connections.icloud, event, newStartIso, newEndIso);
    return { ok: true, start: newStartIso, end: newEndIso, etag: updated.etag, icsRaw: updated.icsRaw };
  }
  return { ok: true, localOnly: true };
}
