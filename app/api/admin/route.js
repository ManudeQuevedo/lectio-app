import { createAdminClient, requireAdmin, requireAdminSession, recentAuthentication, sameOrigin } from "@/lib/server-auth";
import {readBoundedBody} from "@/lib/api-security";
import { FEEDBACK_BUCKET, FEEDBACK_STATUSES } from "@/lib/feedback";
import {sendVaultEmail,resetApprovedEmail,resetRejectedEmail,vaultRestoredEmail,appOrigin} from "@/lib/vault-reset-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" };
const json = (data, status = 200) => Response.json(data, { status, headers: HEADERS });

/**
 * Privacy-by-design Admin API.
 * Restricted to the configured, verified support account with MFA.
 * NEVER reads or exposes user reading state, reflections, vault keys, or calendars.
 * Allowed actions:
 *   - GET: summary counts + feedback list (with short-lived signed screenshot URLs) + audit trail
 *   - POST lookup: find account metadata by EXACT email
 *   - POST list_users: paginated account metadata and pending vault reset requests
 *   - POST vault_reset_approve / vault_reset_reject / vault_restore: authorize recovery
 *   - POST reset_password: send a password recovery email to the user
 *   - POST delete_account: permanently delete a user account
 *   - POST feedback_update: update feedback status / internal notes
 */
export async function GET(req) {
  const adminUser = await requireAdmin(req);
  if (!adminUser) return json({ error: "Forbidden" }, 403);
  const admin = createAdminClient();
  if (!admin) return json({ error: "Service unavailable" }, 503);

  const [{ data: userCount }, { data: feedbackRows }, { data: audit }] = await Promise.all([
    admin.rpc("lectio_admin_user_count"),
    admin.from("lectio_feedback").select("id,created_at,updated_at,kind,message,email,screenshot_path,page_url,locale,viewport,status,admin_notes,notified").order("created_at", { ascending: false }).limit(100),
    admin.from("lectio_admin_audit").select("id,at,admin_email,action,target").order("at", { ascending: false }).limit(40)
  ]);

  const feedback = await Promise.all(
    (feedbackRows || []).map(async row => {
      let screenshot_url = null;
      if (row.screenshot_path) {
        const { data } = await admin.storage.from(FEEDBACK_BUCKET).createSignedUrl(row.screenshot_path, 300);
        screenshot_url = data?.signedUrl || null;
      }
      return { ...row, screenshot_url };
    })
  );

  return json({ adminEmail: adminUser.email, userCount: userCount ?? 0, feedback, audit: audit || [] });
}

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  const session = await requireAdminSession(req);
  if (!session) return json({ error: "Forbidden" }, 403);
  const adminUser=session.user;
  const admin = createAdminClient();
  if (!admin) return json({ error: "Service unavailable" }, 503);

  try {
    if (!req.headers.get("content-type")?.startsWith("application/json")) return json({error:"Invalid request"},400);
    const body = JSON.parse((await readBoundedBody(req,8192)).toString("utf8"));
    const { action } = body || {};

    if (action === "lookup") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!email || !email.includes("@")) return json({ error: "Introduce un correo válido." }, 400);
      const { data, error } = await admin.rpc("lectio_admin_find_user", { p_email: email });
      if (error) return json({ error: "No se pudo consultar." }, 500);
      await admin.from("lectio_admin_audit").insert({ admin_email: adminUser.email, action: "lookup", target: email });
      const user = Array.isArray(data) ? data[0] || null : data || null;
      return json({ user });
    }

    if (action === "reset_password") {
      if (!recentAuthentication(session.claims)) return json({error:"Vuelve a iniciar sesión y verificar tu autenticador antes de enviar la recuperación."},403);
      const email = String(body.email || "").trim().toLowerCase();
      if (!email || !email.includes("@")) return json({ error: "Introduce un correo válido." }, 400);
      const origin = new URL(process.env.MELIOR_BETA_ORIGIN||"https://melior.live").origin;
      // Recovery credentials must NEVER be returned to an administrator.
      const { error } = await admin.auth.resetPasswordForEmail(email, { redirectTo: origin + "/" });
      if (error) return json({ error: "No se pudo enviar el enlace de recuperación." }, 502);
      await admin.from("lectio_admin_audit").insert({ admin_email: adminUser.email, action: "password_reset", target: email });
      return json({ ok: true });
    }

    if (action === "delete_account") {
      if (!recentAuthentication(session.claims)) return json({error:"Vuelve a iniciar sesión y verificar tu autenticador antes de eliminar una cuenta."},403);
      const userId = String(body.userId || "").trim();
      const confirmEmail = String(body.email || "").trim().toLowerCase();
      if (!userId || !confirmEmail) return json({ error: "Faltan datos de confirmación." }, 400);
      if (confirmEmail === adminUser.email.toLowerCase()) {
        return json({ error: "No puedes eliminar tu propia cuenta de admin desde aquí." }, 400);
      }
      const { data: target } = await admin.auth.admin.getUserById(userId);
      if (!target?.user || target.user.email?.toLowerCase() !== confirmEmail) {
        return json({ error: "El correo no coincide con la cuenta." }, 400);
      }
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) return json({ error: "No se pudo eliminar la cuenta." }, 500);
      await admin.from("lectio_admin_audit").insert({ admin_email: adminUser.email, action: "delete_account", target: confirmEmail });
      return json({ ok: true });
    }

    if (action === "list_users") {
      const page = Math.min(Math.max(Number.parseInt(body.page, 10) || 0, 0), 10000);
      const [list, active] = await Promise.all([
        admin.rpc("lectio_admin_list_users", { p_limit: 25, p_offset: page * 25 }),
        admin.rpc("lectio_admin_active_count")
      ]);
      if (list.error || active.error) return json({ error: "No se pudo cargar la lista. ¿Aplicaste la migración de recuperación?" }, 500);
      await admin.rpc("lectio_purge_vault_archives");
      await admin.from("lectio_admin_audit").insert({ admin_email: adminUser.email, action: "list_users", target: `page:${page}` });
      return json({ users: list.data || [], activeCount: active.data ?? 0, page });
    }

    if (["vault_reset_approve", "vault_reset_reject", "vault_restore"].includes(action)) {
      if (action !== "vault_reset_reject" && !recentAuthentication(session.claims)) return json({error:"Vuelve a verificar tu autenticador antes de continuar."},403);
      const userId = String(body.userId || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const { data: target } = await admin.auth.admin.getUserById(userId);
      if (!email || target?.user?.email?.toLowerCase() !== email) return json({ error: "El correo no coincide con la cuenta." }, 400);
      const origin = appOrigin();
      let notified;

      if (action === "vault_restore") {
        const { data, error } = await admin.rpc("lectio_restore_vault", { p_user: userId });
        if (error) return json({ error: "No se pudo restaurar la bóveda." }, 500);
        if (data !== "ok") return json({ error: "No hay una bóveda archivada vigente." }, 409);
        notified = await sendVaultEmail(vaultRestoredEmail({ userEmail: email, origin }));
      } else {
        const requestId = String(body.requestId || "").trim();
        const { data: request } = await admin.from("lectio_vault_resets").select("id").eq("id", requestId).eq("user_id", userId).maybeSingle();
        if (!request) return json({ error: "Solicitud no encontrada." }, 404);
        const decision = action === "vault_reset_approve" ? "approve" : "reject";
        const { data: owner, error } = await admin.rpc("lectio_decide_vault_reset", { p_id: requestId, p_action: decision });
        if (error || owner !== userId) return json({ error: "La solicitud ya cambió. Recarga la lista." }, 409);
        if (decision === "approve") {
          const { data: row } = await admin.from("lectio_vault_resets").select("available_at,expires_at").eq("id", requestId).single();
          notified = Boolean(row) && await sendVaultEmail(resetApprovedEmail({ userEmail: email, origin, availableAt: row.available_at, expiresAt: row.expires_at }));
          // The waiting period only protects the owner if they were told about it.
          if (!notified) {
            await admin.rpc("lectio_decide_vault_reset", { p_id: requestId, p_action: "unapprove" });
            return json({ error: "No se pudo avisar al usuario, así que no se aprobó. Revisa RESEND_API_KEY." }, 502);
          }
        } else notified = await sendVaultEmail(resetRejectedEmail({ userEmail: email, origin }));
      }
      await admin.from("lectio_admin_audit").insert({ admin_email: adminUser.email, action, target: email });
      return json({ ok: true, notified });
    }

    if (action === "feedback_update") {
      const id = String(body.id || "").trim();
      const status = String(body.status || "").trim();
      const admin_notes = body.admin_notes === undefined ? undefined : String(body.admin_notes || "").slice(0, 5000);
      if (!id || !FEEDBACK_STATUSES.includes(status)) return json({ error: "Estado no válido." }, 400);
      const patch = { status, updated_at: new Date().toISOString() };
      if (admin_notes !== undefined) patch.admin_notes = admin_notes;
      const { error } = await admin.from("lectio_feedback").update(patch).eq("id", id);
      if (error) return json({ error: "No se pudo actualizar el feedback." }, 500);
      await admin.from("lectio_admin_audit").insert({ admin_email: adminUser.email, action: "feedback_update", target: `${id}:${status}` });
      return json({ ok: true });
    }

    return json({ error: "Acción no válida." }, 400);
  } catch {
    return json({ error: "Error interno." }, 500);
  }
}
