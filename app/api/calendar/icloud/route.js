import { allowedCaldavHost, parseIcsEvents, rescheduleIcs, toIcsUtc } from "@/lib/calendar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" };
const json = (data, status = 200) => Response.json(data, { status, headers: HEADERS });

function authHeader(appleId, appPassword) {
  return "Basic " + Buffer.from(`${appleId}:${appPassword}`).toString("base64");
}

function sameOrigin(req) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return origin === new URL(req.url).origin;
  } catch {
    return false;
  }
}

async function caldavFetch(url, options) {
  if (!allowedCaldavHost(url)) {
    throw Error("Solo se permiten servidores HTTPS de Apple iCloud CalDAV.");
  }
  return fetch(url, { ...options, redirect: "manual" });
}

function extractHref(xml, tagName) {
  const re = new RegExp(`<[^>]*${tagName}[^>]*>\\s*<[^>]*href[^>]*>([^<]+)<\\/[^>]*href>`, "i");
  const m = xml.match(re);
  return m ? m[1].trim() : null;
}

/**
 * Stateless CalDAV proxy for Apple iCloud.
 * Credentials are used only for the outbound HTTPS request to Apple and are
 * never stored, cached, or logged on the server.
 */
export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  try {
    const body = await req.json();
    const { action, appleId, appPassword, startIso, endIso, href, etag, icsRaw, newStartIso, newEndIso } = body || {};
    if (typeof appleId !== "string" || !appleId.includes("@") || typeof appPassword !== "string" || appPassword.trim().length < 8) {
      return json({ error: "Introduce tu Apple ID y una contraseña de aplicación válida." }, 400);
    }
    const auth = authHeader(appleId.trim(), appPassword.trim());

    if (action === "list") {
      if (!startIso || !endIso) return json({ error: "Faltan fechas de consulta." }, 400);
      // 1. Discover current-user-principal
      const p1 = await caldavFetch("https://caldav.icloud.com/", {
        method: "PROPFIND",
        headers: { Authorization: auth, Depth: "0", "Content-Type": "application/xml; charset=utf-8" },
        body: `<?xml version="1.0" encoding="utf-8"?><propfind xmlns="DAV:"><prop><current-user-principal/></prop></propfind>`
      });
      if (p1.status === 401 || p1.status === 403) {
        return json({ error: "Apple ID o contraseña de aplicación incorrectos." }, 401);
      }
      if (!p1.ok && p1.status !== 207) return json({ error: "No se pudo conectar con iCloud CalDAV." }, 502);
      const xml1 = await p1.text();
      const principal = extractHref(xml1, "current-user-principal");
      if (!principal) return json({ error: "No se encontró el calendario principal de iCloud." }, 502);

      // 2. Discover calendar-home-set
      const principalUrl = new URL(principal, "https://caldav.icloud.com").href;
      const p2 = await caldavFetch(principalUrl, {
        method: "PROPFIND",
        headers: { Authorization: auth, Depth: "0", "Content-Type": "application/xml; charset=utf-8" },
        body: `<?xml version="1.0" encoding="utf-8"?><propfind xmlns="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav"><prop><C:calendar-home-set/></prop></propfind>`
      });
      if (!p2.ok && p2.status !== 207) return json({ error: "No se pudo leer la ubicación de calendarios." }, 502);
      const xml2 = await p2.text();
      const home = extractHref(xml2, "calendar-home-set");
      if (!home) return json({ error: "No se encontró la carpeta de calendarios." }, 502);

      const homeUrl = home.startsWith("http") ? home : new URL(home, principalUrl).href;
      // 3. List calendars
      const p3 = await caldavFetch(homeUrl, {
        method: "PROPFIND",
        headers: { Authorization: auth, Depth: "1", "Content-Type": "application/xml; charset=utf-8" },
        body: `<?xml version="1.0" encoding="utf-8"?><propfind xmlns="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav"><prop><displayname/><resourcetype/></prop></propfind>`
      });
      if (!p3.ok && p3.status !== 207) return json({ error: "No se pudieron listar los calendarios." }, 502);
      const xml3 = await p3.text();
      const responses = xml3.match(/<[^>]*response[\s\S]*?<\/[^>]*response>/gi) || [];
      const calendarUrls = [];
      for (const r of responses) {
        if (!/calendar/i.test(r) || /calendar-home-set/i.test(r)) continue;
        const h = r.match(/<[^>]*href[^>]*>([^<]+)<\/[^>]*href>/i)?.[1]?.trim();
        if (!h) continue;
        const full = h.startsWith("http") ? h : new URL(h, homeUrl).href;
        if (allowedCaldavHost(full) && full !== homeUrl) calendarUrls.push(full);
      }

      const startUtc = toIcsUtc(startIso);
      const endUtc = toIcsUtc(endIso);
      const reportBody = `<?xml version="1.0" encoding="utf-8"?><C:calendar-query xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav"><D:prop><D:getetag/><C:calendar-data/></D:prop><C:filter><C:comp-filter name="VCALENDAR"><C:comp-filter name="VEVENT"><C:time-range start="${startUtc}" end="${endUtc}"/></C:comp-filter></C:comp-filter></C:filter></C:calendar-query>`;

      const events = [];
      for (const calUrl of calendarUrls.slice(0, 6)) {
        const rep = await caldavFetch(calUrl, {
          method: "REPORT",
          headers: { Authorization: auth, Depth: "1", "Content-Type": "application/xml; charset=utf-8" },
          body: reportBody
        });
        if (!rep.ok && rep.status !== 207) continue;
        const repXml = await rep.text();
        const items = repXml.match(/<[^>]*response[\s\S]*?<\/[^>]*response>/gi) || [];
        for (const item of items) {
          const itemHref = item.match(/<[^>]*href[^>]*>([^<]+)<\/[^>]*href>/i)?.[1]?.trim();
          const itemEtag = item.match(/<[^>]*getetag[^>]*>([^<]+)<\/[^>]*getetag>/i)?.[1]?.trim();
          const calData = item.match(/<[^>]*calendar-data[^>]*>([\s\S]*?)<\/[^>]*calendar-data>/i)?.[1];
          if (!calData) continue;
          const decoded = calData
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"');
          const fullHref = itemHref ? (itemHref.startsWith("http") ? itemHref : new URL(itemHref, calUrl).href) : null;
          events.push(...parseIcsEvents(decoded, { href: fullHref, etag: itemEtag, calendarId: calUrl }));
        }
      }
      return json({ events });
    }

    if (action === "reschedule") {
      if (!href || !icsRaw || !newStartIso || !newEndIso || !allowedCaldavHost(href)) {
        return json({ error: "Datos incompletos para reprogramar el evento." }, 400);
      }
      const updatedIcs = rescheduleIcs(icsRaw, newStartIso, newEndIso);
      const headers = { Authorization: auth, "Content-Type": "text/calendar; charset=utf-8" };
      if (etag) headers["If-Match"] = etag;
      const put = await caldavFetch(href, { method: "PUT", headers, body: updatedIcs });
      if (!put.ok) return json({ error: "No se pudo actualizar el evento en iCloud." }, 502);
      return json({ ok: true, etag: put.headers.get("etag") || null, icsRaw: updatedIcs });
    }

    return json({ error: "Acción no válida." }, 400);
  } catch (e) {
    return json({ error: "No se pudo completar la operación con iCloud." }, 500);
  }
}
