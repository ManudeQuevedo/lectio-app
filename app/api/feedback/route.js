import { randomUUID } from "node:crypto";
import { createAdminClient, hashIp, ipKey, requestCsrfValid, getAuthenticatedUser, sameOrigin, reserveLimit, verifyFeedbackCaptcha } from "@/lib/server-auth";
import {readBoundedBody} from "@/lib/api-security";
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
import { feedbackNotification } from "@/lib/feedback-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" };
const MAX_BODY_BYTES=FEEDBACK_SCREENSHOT_MAX_BYTES+64*1024;
const MIN_OPEN_MS = 2000;

const fail = (error, status) => Response.json({ error }, { status, headers: HEADERS });
const str = v => (typeof v === "string" ? v : "");

async function notifyByEmail({ user, admin, ...details }) {
  const apiKey = process.env.RESEND_API_KEY || "";
  if (!apiKey) return false;
  try {
    const profile = user ? await admin.from("lectio_profiles").select("username").eq("user_id", user.id).maybeSingle() : null;
    const payload = feedbackNotification({
      ...details,
      name: user?.user_metadata?.full_name || user?.user_metadata?.name || "",
      username: profile?.data?.username || "",
      accountEmail: user?.email || "",
      origin: process.env.MELIOR_BETA_ORIGIN || "https://melior.live",
      from: process.env.FEEDBACK_FROM_EMAIL || "Melior <support@melior.live>",
      to: process.env.FEEDBACK_NOTIFY_EMAIL || ""
    });
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal:AbortSignal.timeout(6000),
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(req) {
  try {
    if(!sameOrigin(req)) return fail("forbidden",403);
    const contentType=req.headers.get("content-type")||"";
    if(!contentType.startsWith("multipart/form-data;"))return fail("invalid_request",400);
    const admin=createAdminClient(),ipHash=ipKey(req);
    if(!admin||!ipHash)return fail("not_configured",503);
    // Bound all incoming attempts before allocating/parsing uploads.
    const admitted=await reserveLimit(admin,"feedback_ip",ipHash);
    if(admitted===null)return fail("not_configured",503);
    if(!admitted)return fail("rate_limited",429);
    let bytes;
    try{bytes=await readBoundedBody(req,MAX_BODY_BYTES)}catch{return fail("image_too_large",413)}
    const form=await new Response(bytes,{headers:{"Content-Type":contentType}}).formData();
    // Bind the unpredictable signed request token to this browser's HttpOnly cookie.
    if(!requestCsrfValid(req,str(form.get("csrf_token"))))return fail("invalid_csrf",403);

    // 2. Honeypot + timing (pretend success so bots learn nothing)
    if (str(form.get("website")).trim() !== "") {
      return Response.json({ success: true }, { headers: HEADERS });
    }
    const openedAt = Number(str(form.get("opened_at")));
    if (!openedAt || Date.now() - openedAt < MIN_OPEN_MS) {
      return fail("invalid_request",400);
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

    // Mandatory server-verified, single-use Turnstile response before durable writes.
    if(!await verifyFeedbackCaptcha(req,str(form.get("captcha_token"))))return fail("invalid_captcha",403);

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

    // Reserve the quota atomically, fail closed, and enforce a service-wide send cap.
    for(const [scope,key] of [["feedback_send_ip",ipHash],["feedback_send_global",hashIp("feedback-global")]]){
      const allowed=await reserveLimit(admin,scope,key);
      if(allowed===null)return fail("not_configured",503);
      if(!allowed)return fail("rate_limited",429);
    }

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

    const notified = await notifyByEmail({ user, admin, id: data.id, kind, message, email, pageUrl, locale, hasScreenshot: Boolean(screenshotPath) });
    if (notified) {
      await admin.from("lectio_feedback").update({ notified: true }).eq("id", data.id);
    }

    return Response.json({ success: true, id: data.id }, { headers: HEADERS });
  } catch {
    return fail("internal_error", 500);
  }
}
