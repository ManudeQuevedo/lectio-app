import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";

export function supabaseEnv() {
  const url = process.env.NEXT_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.NEXT_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  const secret = process.env.LECTIO_SUPABASE_SECRET_KEY || "";
  return { url, key, secret };
}

export function createAdminClient() {
  const { url, secret } = supabaseEnv();
  if (!url || !secret.startsWith("sb_secret_")) return null;
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
}

function csrfSecret() {
  return process.env.LECTIO_CSRF_SECRET || process.env.CSRF_SECRET || process.env.LECTIO_SUPABASE_SECRET_KEY || "";
}

/** Stateless timestamped HMAC CSRF token (no extra dependencies). */
export function generateCsrfToken() {
  const secret = csrfSecret();
  if (!secret) return "";
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = createHmac("sha256", secret).update(`csrf:${ts}`).digest("hex");
  return `${ts}.${sig}`;
}

export function validateCsrfToken(token, maxAgeSec = 7200) {
  const secret = csrfSecret();
  if (!secret || typeof token !== "string") return false;
  const [ts, sig] = token.split(".");
  if (!/^\d{10}$/.test(ts || "") || !/^[a-f0-9]{64}$/.test(sig || "")) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > maxAgeSec) return false;
  const expected = createHmac("sha256", secret).update(`csrf:${ts}`).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

export function hashIp(ip) {
  return createHmac("sha256", csrfSecret() || "lectio-fallback").update(String(ip || "unknown")).digest("hex");
}

export function adminEmailSet() {
  const raw = process.env.LECTIO_ADMIN_EMAILS || "";
  return new Set(
    raw
      .split(",")
      .map(s => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

/** Verifies the caller's Supabase bearer token and returns the auth user. */
export async function getAuthenticatedUser(req) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

/** Verifies the caller is an explicitly configured admin email. */
export async function requireAdmin(req) {
  const user = await getAuthenticatedUser(req);
  if (!user || !user.email) return null;
  const admins = adminEmailSet();
  if (!admins.size || !admins.has(user.email.toLowerCase())) return null;
  return user;
}

export function sameOrigin(req) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return origin === new URL(req.url).origin;
  } catch {
    return false;
  }
}
