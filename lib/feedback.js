// Shared helpers for the feedback widget (adapted from Noctra Studio).
// Pure functions only so they can be unit tested with `node --test`.

export const FEEDBACK_KINDS = ["problem", "suggestion", "comment"];
export const FEEDBACK_MESSAGE_MAX = 5000;
export const FEEDBACK_SCREENSHOT_MAX_BYTES = 3 * 1024 * 1024;
export const FEEDBACK_BUCKET = "lectio-feedback";
export const FEEDBACK_IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp"
};
export const FEEDBACK_STATUSES = ["new", "in_review", "resolved", "dismissed"];

export function parseFeedbackKind(value) {
  return typeof value === "string" && FEEDBACK_KINDS.includes(value) ? value : null;
}

/** Detects the real image type from magic bytes (never trust client MIME). */
export function detectImageMime(bytes) {
  if (!(bytes instanceof Uint8Array)) return null;
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/** Keeps only path + query so we never store hashes or external origins. */
export function normalizePageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value, "https://lectio.local");
    return `${url.pathname}${url.search}`.slice(0, 500);
  } catch {
    return null;
  }
}

export function normalizeViewport(value) {
  return typeof value === "string" && /^\d{2,5}x\d{2,5}$/.test(value) ? value : null;
}

export function stripHtml(text) {
  return String(text || "").replace(/<[^>]*>/g, "").trim();
}
