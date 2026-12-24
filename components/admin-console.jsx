"use client";
import { useEffect, useState, useRef } from "react";
import { Shield, Search, KeyRound, Trash2, MessageSquare, ArrowLeft, LogOut, ShieldCheck } from "@/components/icons";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getSupabase } from "@/lib/supabase";
import AdminUsersPanel from "@/components/admin-users-panel";
import BetaAdminPanel from "@/components/beta-admin-panel";

const MfaChallenge = dynamic(() => import("@/components/account-settings").then(m => m.MfaChallenge), { loading: () => <p role="status" className="text-sm">Cargando…</p> });

export default function AdminConsole({ config }) {
  const [token, setToken] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [foundUser, setFoundUser] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reauth, setReauth] = useState(null);
  const [reauthDone, setReauthDone] = useState(false);

  const sessionEpoch = useRef(0);
  const activeToken = useRef("");
  useEffect(() => {
    if (!config) { setError("Configuración de Supabase no disponible."); return; }
    const client = getSupabase(config);
    let live = true;
    const accept = (session) => {
      if (!live) return;
      const access = session?.access_token || "";
      if (access && activeToken.current === access) return;
      activeToken.current = access;
      const epoch = ++sessionEpoch.current;
      setToken(access); setData(null); setFoundUser(null); setLookupEmail(""); setMsg(""); setBusy(false);
      if (!access) { setError("Inicia sesión primero con una cuenta de administrador."); return; }
      void loadOverview(access, epoch);
    };
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => accept(session));
    const start = sessionEpoch.current;
    client.auth.getSession().then(({data}) => { if (live && sessionEpoch.current === start) accept(data?.session); });
    return () => { live = false; sessionEpoch.current++; activeToken.current = ""; subscription.unsubscribe(); };
  }, [config]);

  async function loadOverview(access = activeToken.current, epoch = sessionEpoch.current) {
    setError("");
    try {
      const res = await fetch("/api/admin", { headers: { Authorization: `Bearer ${access}` }, cache:"no-store" });
      if (epoch !== sessionEpoch.current) return;
      if (!res.ok) { setData(null); setFoundUser(null); setError(res.status === 403 ? "Acceso reservado a la cuenta autorizada con autenticación en dos pasos. Verifica tu identidad e inténtalo de nuevo." : "No se pudo cargar la consola."); return; }
      const overview = await res.json();
      if (epoch === sessionEpoch.current) setData(overview);
    } catch { if (epoch === sessionEpoch.current) { setData(null); setError("No se pudo cargar la consola."); } }
  }

  async function openReauth() {
    if (!config) return;
    setError(""); setReauthDone(false);
    const { data, error: factorError } = await getSupabase(config).auth.mfa.listFactors();
    if (factorError) { setError("No se pudo cargar tu autenticación en dos pasos. Intenta de nuevo."); return; }
    setReauth((data?.totp || []).filter(f => f.status === "verified"));
  }

  async function signOut() {
    try { await getSupabase(config).auth.signOut({ scope: "local" }); }
    finally { window.location.assign("/"); }
  }

  async function post(payload) {
    const epoch = sessionEpoch.current;
    setBusy(true);
    setMsg("");
    setError("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (epoch !== sessionEpoch.current) return null;
      if (!res.ok) throw Error(json.error || "Error");
      return json;
    } catch (e) {
      if (epoch === sessionEpoch.current) setError(e.message);
      return null;
    } finally {
      if (epoch === sessionEpoch.current) setBusy(false);
    }
  }

  async function handleLookup(e) {
    e.preventDefault();
    const res = await post({ action: "lookup", email: lookupEmail });
    if (res) {
      setFoundUser(res.user);
      if (!res.user) setMsg("No se encontró ninguna cuenta con ese correo.");
    }
  }

  async function handleResetPassword(email) {
    if (!confirm(`¿Enviar enlace para restablecer contraseña a ${email}?`)) return;
    const res = await post({ action: "reset_password", email });
    if (res?.ok) {
      setMsg(`Enlace de recuperación enviado a ${email}.`);
    }
  }

  async function handleDeleteAccount(user) {
    const typed = prompt(`Escribe exactamente "${user.email}" para eliminar permanentemente esta cuenta:`);
    if (typed?.trim().toLowerCase() !== user.email.toLowerCase()) return;
    const res = await post({ action: "delete_account", userId: user.id, email: user.email });
    if (res?.ok) {
      setFoundUser(null);
      setMsg(`Cuenta ${user.email} eliminada.`);
      loadOverview();
    }
  }

  async function handleFeedbackUpdate(id, status, admin_notes) {
    const res = await post({ action: "feedback_update", id, status, admin_notes });
    if (res?.ok) {
      setMsg("Estado de feedback actualizado.");
      loadOverview();
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Shield className="text-primary" size={24} />
          <h1 className="editorial-title text-3xl">Melior Admin</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft size={16} /> Volver a Melior
          </Link>
          {config && token && <Button size="sm" variant="outline" onClick={signOut}><LogOut size={15} /> Cerrar sesión</Button>}
        </div>
      </div>

      <p className="rounded-[2px] border border-border bg-secondary p-4 text-sm text-secondary-foreground">
        Privacidad estricta: esta consola no tiene acceso a libros, reflexiones, calendarios ni bóvedas de cifrado. Lista datos de cuenta (nunca su contenido), permite restablecer contraseñas, eliminar cuentas y autorizar reinicios de bóveda, dar seguimiento a comentarios y gestionar solicitudes de beta.
      </p>

      {error && <p role="alert" className="rounded-[2px] border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}{!token && config && <> <Link href="/?auth=signin" className="underline">Iniciar sesión</Link> y después volver a este panel.</>}</p>}
      {reauth && (
        <Card className="p-5 mx-auto w-full max-w-md">
          <MfaChallenge client={getSupabase(config)} factors={reauth} onVerified={() => { setReauth(null); setReauthDone(true); }} onSignOut={signOut} />
          <Button variant="outline" className="mt-3 w-full" onClick={() => setReauth(null)}>Cancelar</Button>
        </Card>
      )}
      {reauthDone && !reauth && <p role="status" className="rounded-[2px] border border-border bg-card p-3 text-sm">Identidad verificada. Tienes 5 minutos para aprobar solicitudes.</p>}
      {msg && <p role="status" className="rounded-[2px] border border-border bg-card p-3 text-sm break-all">{msg}</p>}

      {data && (
        <>
          {data.adminEmail?.trim().toLowerCase()==="support@melior.live" && <BetaAdminPanel config={config} onReauth={openReauth} />}
          <Card className="p-5 grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold">Gestión de cuentas</h2>
              <Badge>{data.userCount} cuentas registradas</Badge>
            </div>
            <form onSubmit={handleLookup} className="flex gap-2">
              <Input
                type="email"
                required
                value={lookupEmail}
                onChange={e => setLookupEmail(e.target.value)}
                placeholder="correo-exacto@ejemplo.com"
                aria-label="Buscar por correo exacto"
              />
              <Button type="submit" disabled={busy}><Search size={16} /> Buscar</Button>
            </form>
            {foundUser && (
              <div className="rounded-[2px] border border-border p-4 grid gap-3">
                <div className="text-sm">
                  <p className="font-semibold break-all">{foundUser.email}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Alta: {new Date(foundUser.created_at).toLocaleDateString("es-MX")} · Último acceso: {foundUser.last_sign_in_at ? new Date(foundUser.last_sign_in_at).toLocaleDateString("es-MX") : "Nunca"} · MFA: {foundUser.mfa ? "Activo" : "No"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => handleResetPassword(foundUser.email)}>
                    <KeyRound size={15} /> Restablecer contraseña
                  </Button>
                  <Button size="sm" variant="destructive" disabled={busy} onClick={() => handleDeleteAccount(foundUser)}>
                    <Trash2 size={15} /> Eliminar cuenta
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <AdminUsersPanel post={post} busy={busy} onReauth={openReauth} onMessage={setMsg} />

          <Card className="p-5 grid gap-4">
            <div className="flex items-center gap-2">
              <MessageSquare size={20} className="text-primary" />
              <h2 className="font-serif text-xl font-semibold">Feedback ({data.feedback.length})</h2>
            </div>
            {data.feedback.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay comentarios registrados.</p>
            ) : (
              <div className="grid gap-3">
                {data.feedback.map(f => (
                  <FeedbackRow key={f.id} item={f} busy={busy} onUpdate={handleFeedbackUpdate} />
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </main>
  );
}

function FeedbackRow({ item, busy, onUpdate }) {
  const [status, setStatus] = useState(item.status);
  const [notes, setNotes] = useState(item.admin_notes || "");
  return (
    <div className="rounded-[2px] border border-border p-4 grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{item.kind}</Badge>
          <Badge className="bg-secondary text-primary">{item.status}</Badge>
          <span className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString("es-MX")}</span>
        </div>
        {item.email && <span className="text-xs text-muted-foreground">{item.email}</span>}
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{item.message}</p>
      {item.screenshot_url && (
        <a href={item.screenshot_url} target="_blank" rel="noreferrer" className="text-xs text-primary underline">
          Ver captura adjunta (enlace temporal)
        </a>
      )}
      <div className="grid gap-2 sm:grid-cols-[180px_1fr_auto] items-start">
        <Select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="new">Nuevo</option>
          <option value="in_review">En revisión</option>
          <option value="resolved">Resuelto</option>
          <option value="dismissed">Descartado</option>
        </Select>
        <Textarea rows={1} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notas internas…" />
        <Button size="sm" variant="outline" disabled={busy} onClick={() => onUpdate(item.id, status, notes)}>Guardar</Button>
      </div>
    </div>
  );
}
