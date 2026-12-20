import { createAdminClient, getAuthenticatedUser, sameOrigin } from "@/lib/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" };
const json = (data, status = 200) => Response.json(data, { status, headers: HEADERS });

/** Allows the authenticated owner to permanently delete their own account. */
export async function DELETE(req) {
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return json({ error: "Unauthorized" }, 401);
    const admin = createAdminClient();
    if (!admin) return json({ error: "Service unavailable" }, 503);
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return json({ error: "Could not delete account" }, 500);
    return json({ ok: true });
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}
