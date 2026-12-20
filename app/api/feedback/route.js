import { randomUUID } from "node:crypto";
import { createAdminClient, hashIp, validateCsrfToken, getAuthenticatedUser } from "@/lib/server-auth";
import {
  FEEDBACK_BUCKET,
  FEEDBACK_IMAGE_TYPES,
  FEEDBACK_MESSAGE_MAX,
  FEEDBACK_SCREENSHOT_MAX_BYTES,
  detectImageMime,
  normalizePageUrl,
  normalizeViewport,
  parseFeedbackKind,
  stripHtml
} from "@/lib/feedback";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" };
const RATE_LIMIT = 5;
const WINDOW_MINUTES = 60;
const MIN_OPEN_MS = 2000;

const fail = (error, status) => Response.json({ error }, { status, headers: HEADERS });
const str = v => (typeof v === "string" ? v : "");

async function notifyByEmail({ id, kind, message, email, pageUrl, locale }) {
  const apiKey = process.env.RESEND_API_KEY || "";
  const to = process.env.FEEDBACK_NOTIFY_EMAIL || "";
  const from = process.env.FEEDBACK_FROM_EMAIL || "Lectio <onboarding@resend.dev>";
  if (!apiKey || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email || undefined,
        subject: `[Lectio Feedback · ${kind}] ${message.slice(0, 60)}`,
        text: [
          `ID: ${id}`,
          `Tipo: ${kind}`,
          `Idioma: ${locale}`,
          `Página: ${pageUrl || "-"}`,
          `Correo de respuesta: ${email || "No proporcionado"}`,
          "",
          message
        ].join("\n")
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(req) {
  try {
    const form = await req.formData();

    // 1. CSRF (validated when configured on the server)
    const csrf = str(form.get("csrf_token"));
    if (process.env.LECTIO_CSRF_SECRET || process.env.CSRF_SECRET || process.env.LECTIO_SUPABASE_SECRET_KEY) {
      if (!csrf || !validateCsrfToken(csrf)) return fail("invalid_csrf", 403);
    }

    // 2. Honeypot + timing (pretend success so bots learn nothing)
    if (str(form.get("website")).trim() !== "") {
      return Response.json({ success: true }, { headers: HEADERS });
    }
    const openedAt = Number(str(form.get("opened_at")));
    if (!openedAt || Date.now() - openedAt < MIN_OPEN_MS) {
      return Response.json({ success: true }, { headers: HEADERS });
    }

    // 3. Validate fields
    const kind = parseFeedbackKind(str(form.get("kind")));
    if (!kind) return fail("invalid_kind", 400);

    const message = stripHtml(str(form.get("message")));
    if (!message) return fail("empty_message", 400);
    if (message.length > FEEDBACK_MESSAGE_MAX) return fail("message_too_long", 400);

    const rawEmail = str(form.get("email")).trim().toLowerCase();
    let email = null;
    if (rawEmail) {
      if (rawEmail.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rawEmail)) {
        return fail("invalid_email", 400);
      }
      email = rawEmail;
    }

    const locale = str(form.get("locale")) === "en" ? "en" : "es";

    // 4. Screenshot (magic-bytes check)
    let screenshot = null;
    const file = form.get("screenshot");
    if (file instanceof File && file.size > 0) {
      if (file.size > FEEDBACK_SCREENSHOT_MAX_BYTES) return fail("image_too_large", 413);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const mime = detectImageMime(bytes);
      if (!mime) return fail("invalid_image", 400);
      screenshot = { bytes, mime };
    }

    const admin = createAdminClient();
    if (!admin) return fail("not_configured", 503);

    // 5. Rate limit by hashed IP
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const ipHash = hashIp(ip);
    const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();
    const { count } = await admin
      .from("lectio_feedback")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", since);
    if ((count ?? 0) >= RATE_LIMIT) return fail("rate_limited", 429);

    // Optional signed-in user reference (still private from other users)
    const user = await getAuthenticatedUser(req).catch(() => null);

    // 6. Upload screenshot first (never drop feedback if storage fails)
    let screenshotPath = null;
    if (screenshot) {
      const now = new Date();
      const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${FEEDBACK_IMAGE_TYPES[screenshot.mime]}`;
      const { error: uploadError } = await admin.storage
        .from(FEEDBACK_BUCKET)
        .upload(path, screenshot.bytes, { contentType: screenshot.mime, upsert: false });
      if (!uploadError) screenshotPath = path;
    }

    const pageUrl = normalizePageUrl(str(form.get("page_url")));
    const { data, error } = await admin
      .from("lectio_feedback")
      .insert({
        user_id: user?.id || null,
        kind,
        message,
        email,
        screenshot_path: screenshotPath,
        page_url: pageUrl,
        locale,
        user_agent: (req.headers.get("user-agent") || "").slice(0, 400) || null,
        viewport: normalizeViewport(str(form.get("viewport"))),
        ip_hash: ipHash
      })
      .select("id")
      .single();

    if (error || !data) {
      if (screenshotPath) await admin.storage.from(FEEDBACK_BUCKET).remove([screenshotPath]);
      return fail("internal_error", 500);
    }

    const notified = await notifyByEmail({ id: data.id, kind, message, email, pageUrl, locale });
    if (notified) {
      await admin.from("lectio_feedback").update({ notified: true }).eq("id", data.id);
    }

    return Response.json({ success: true, id: data.id }, { headers: HEADERS });
  } catch {
    return fail("internal_error", 500);
  }
}
