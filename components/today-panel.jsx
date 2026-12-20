"use client";
import { useEffect, useState } from "react";
import { CalendarDays, Check, Forward, CalendarClock, RefreshCw, Plus, Plug, Unplug } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { lifeAreasOf,areaLabel,LIFE_COLORS } from "@/lib/personal-reset";
import { Input,Select } from "@/components/ui/input";
import { usePreferences } from "@/components/preferences";
import { formatEventTime } from "@/lib/calendar";
import {
  loadConnections,
  saveConnection,
  fetchAllCalendarEvents,
  rescheduleRemoteEvent,
  syncBusyBlocks
} from "@/lib/calendar-client";
import { getDayPlan, mergeDayEvents, updateDayItem, addManualDayItem, setDayPlan } from "@/lib/life-growth";

const DECISION_META = {
  pending: { es: "Por decidir", en: "Undecided", tone: "bg-muted text-muted-foreground" },
  commit: { es: "Me comprometo", en: "Committed", tone: "bg-secondary text-primary" },
  delegate: { es: "Delegar", en: "Delegate", tone: "bg-muted text-foreground" },
  reschedule: { es: "Reprogramado", en: "Rescheduled", tone: "bg-muted text-foreground" }
};

export default function TodayPanel({ state, onChange, day, client, userId, onNotify }) {
  const { language } = usePreferences();
  const say = (en, es) => (language === "es" ? es : en);
  const locale = language === "es" ? "es-MX" : "en-US";

  const [connections, setConnections] = useState({});
  const [setupOpen, setSetupOpen] = useState(false);
  const [activeProvider, setActiveProvider] = useState("google");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [manualTitle, setManualTitle] = useState("");
  const [manualArea,setManualArea]=useState("");
  const areas=lifeAreasOf(state);
  const [editing, setEditing] = useState(null); // { id, mode: 'delegate' | 'reschedule', value, time }

  useEffect(() => {
    setConnections(loadConnections());
  }, []);

  const items = getDayPlan(state, day);
  const connectedList = Object.keys(connections).filter(
    k => connections[k]?.accessToken || (connections[k]?.appleId && connections[k]?.appPassword)
  );

  async function refreshCalendar(currentConns = connections) {
    setBusy(true);
    setStatusMsg("");
    try {
      const { events, errors } = await fetchAllCalendarEvents(currentConns, day);
      const merged = mergeDayEvents(items, events);
      onChange(setDayPlan(state, day, merged));
      if (client && userId) {
        syncBusyBlocks(client, userId, events).catch(() => {});
      }
      if (errors.length) {
        setStatusMsg(errors.map(e => `${e.provider}: ${e.message}`).join(" · "));
      } else {
        setStatusMsg(say(`Synced ${events.length} events.`, `${events.length} eventos sincronizados.`));
      }
    } catch {
      setStatusMsg(say("Could not sync calendar right now.", "No se pudo sincronizar el calendario ahora."));
    } finally {
      setBusy(false);
    }
  }

  function handleSaveProvider(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    let data = null;
    if (activeProvider === "icloud") {
      const appleId = String(f.get("appleId") || "").trim();
      const appPassword = String(f.get("appPassword") || "").trim();
      if (!appleId || !appPassword) return;
      data = { appleId, appPassword };
    } else {
      const accessToken = String(f.get("accessToken") || "").trim();
      if (!accessToken) return;
      data = { accessToken };
    }
    const next = saveConnection(activeProvider, data);
    setConnections(next);
    setSetupOpen(false);
    onNotify?.(say("Calendar connected on this device.", "Calendario conectado en este dispositivo."));
    refreshCalendar(next);
  }

  function handleDisconnect(provider) {
    const next = saveConnection(provider, null);
    setConnections(next);
    onNotify?.(say("Calendar disconnected.", "Calendario desconectado."));
  }

  async function connectOAuthViaSupabase(provider) {
    if (!client) {
      setActiveProvider(provider === "azure" ? "outlook" : "google");
      setSetupOpen(true);
      return;
    }
    const scopes =
      provider === "google"
        ? "https://www.googleapis.com/auth/calendar.events"
        : "Calendars.ReadWrite offline_access";
    const { data, error } = await client.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + "/", scopes }
    });
    if (error && !data?.url) {
      setStatusMsg(say("OAuth provider is not enabled yet. You can paste a token manually below.", "Este proveedor OAuth aún no está activo. Puedes usar un token manual abajo."));
      setActiveProvider(provider === "azure" ? "outlook" : "google");
      setSetupOpen(true);
    }
  }

  function commitItem(item) {
    onChange(updateDayItem(state, day, item.id, { decision: "commit" }));
    onNotify?.(say("Committed for today.", "Comprometido para hoy."));
  }

  function confirmDelegate(item) {
    const delegateTo = String(editing?.value || "").trim();
    onChange(updateDayItem(state, day, item.id, { decision: "delegate", delegateTo }));
    setEditing(null);
    onNotify?.(say("Marked to delegate.", "Marcado para delegar."));
  }

  async function confirmReschedule(item) {
    const newDate = String(editing?.value || "").trim();
    if (!newDate) return;
    const newTime = String(editing?.time || "").trim() || null;
    setBusy(true);
    try {
      const result = await rescheduleRemoteEvent(connections, item, newDate, newTime);
      const patch = {
        decision: "reschedule",
        rescheduledTo: newTime ? `${newDate} ${newTime}` : newDate,
        ...(result.start ? { start: result.start } : {}),
        ...(result.end ? { end: result.end } : {}),
        ...(result.etag ? { etag: result.etag } : {}),
        ...(result.icsRaw ? { icsRaw: result.icsRaw } : {})
      };
      onChange(updateDayItem(state, day, item.id, patch));
      setEditing(null);
      onNotify?.(
        result.localOnly
          ? say("Rescheduled locally.", "Reprogramado en tu plan.")
          : say("Updated in your calendar.", "Actualizado en tu calendario.")
      );
    } catch (err) {
      setStatusMsg(err?.message || say("Could not reschedule event.", "No se pudo reprogramar el evento."));
    } finally {
      setBusy(false);
    }
  }

  function handleAddManual(e) {
    e.preventDefault();
    try {
      onChange(addManualDayItem(state, day, { title: manualTitle,lifeAreaId:areas.some(a=>a.id===manualArea&&!a.archived)?manualArea:"" }));
      setManualTitle("");setManualArea("");
    } catch {}
  }

  const pendingCount = items.filter(i => (i.decision || "pending") === "pending").length;

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <CalendarDays size={19} className="text-primary" />
          <h2 className="editorial-title text-[1.4rem] sm:text-[1.6rem]">
            {say("Today's focus", "Pendientes de hoy")}
          </h2>
          {pendingCount > 0 && (
            <Badge className="bg-secondary text-primary font-tabular">{pendingCount}</Badge>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {connectedList.length > 0 && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => refreshCalendar()}>
              <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
              {say("Sync", "Sincronizar")}
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => setSetupOpen(v => !v)}>
            <Plug size={15} />
            {say("Calendars", "Calendarios")}
          </Button>
        </div>
      </div>

      <p className="mb-4 font-serif text-[0.98rem] text-muted-foreground">
        {say(
          "Which meetings or tasks do you commit to today, which will you delegate, and which will you move to another day?",
          "¿A cuáles te comprometes hoy, cuáles decides delegar y cuáles prefieres mover a otro momento o día?"
        )}
      </p>

      {setupOpen && (
        <div className="mb-5 grid gap-4 rounded-[2px] border border-border bg-muted/40 p-4">
          <div className="flex flex-wrap gap-2">
            {[
              ["google", "Google Calendar"],
              ["outlook", "Outlook / 365"],
              ["icloud", "Apple iCloud"]
            ].map(([id, label]) => (
              <Button
                key={id}
                size="sm"
                type="button"
                variant={activeProvider === id ? "default" : "outline"}
                onClick={() => setActiveProvider(id)}
              >
                {label}
                {connectedList.includes(id) && " ✓"}
              </Button>
            ))}
          </div>

          {connectedList.includes(activeProvider) ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">
                {say("Connected on this device only (never stored in plaintext on the server).", "Conectado solo en este dispositivo (nunca se guarda en texto plano en el servidor).")}
              </span>
              <Button size="sm" variant="outline" onClick={() => handleDisconnect(activeProvider)}>
                <Unplug size={14} /> {say("Disconnect", "Desconectar")}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSaveProvider} className="grid gap-3">
              {activeProvider === "icloud" ? (
                <>
                  <p className="text-xs text-muted-foreground">
                    {say(
                      "Use an Apple app-specific password (appleid.apple.com). Credentials are proxied statelessly over HTTPS and never stored on our server.",
                      "Usa una contraseña de aplicación de Apple (appleid.apple.com). Las credenciales se usan solo en tránsito por HTTPS y nunca se guardan en el servidor."
                    )}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input name="appleId" type="email" required placeholder="tu@icloud.com" aria-label="Apple ID" />
                    <Input name="appPassword" type="password" required placeholder="xxxx-xxxx-xxxx-xxxx" aria-label={say("App password", "Contraseña de aplicación")} />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => connectOAuthViaSupabase(activeProvider === "google" ? "google" : "azure")}
                    >
                      {say(`Connect with ${activeProvider === "google" ? "Google" : "Microsoft"}`, `Conectar con ${activeProvider === "google" ? "Google" : "Microsoft"}`)}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {say(
                      "Or paste a read/write OAuth access token for local device sync:",
                      "O pega un token OAuth con permiso de lectura y escritura para sincronizar desde este dispositivo:"
                    )}
                  </p>
                  <Input
                    name="accessToken"
                    type="password"
                    required
                    placeholder={say("Access token", "Token de acceso")}
                    aria-label={say("Access token", "Token de acceso")}
                  />
                </>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setSetupOpen(false)}>
                  {say("Cancel", "Cancelar")}
                </Button>
                <Button type="submit" size="sm">{say("Save connection", "Guardar conexión")}</Button>
              </div>
            </form>
          )}
        </div>
      )}

      {statusMsg && <p role="status" className="mb-3 text-xs text-muted-foreground">{statusMsg}</p>}

      <div className="grid gap-2">
        {items.map(item => {
          const decision = item.decision || "pending";
          const meta = DECISION_META[decision] || DECISION_META.pending;
          const timeLabel = formatEventTime(item, locale);
          const isEditingThis = editing?.id === item.id;
          const area=areas.find(a=>a.id===item.lifeAreaId);
          return (
            <div key={item.id} className="rounded-[2px] border border-border p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium leading-snug">{item.title}</p>{area&&<p className="flex items-center gap-2 text-xs mt-1"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:LIFE_COLORS[area.color]}}/>{areaLabel(area,language)}</p>}
                  <p className="mt-0.5 text-xs text-muted-foreground font-tabular">
                    {timeLabel ? timeLabel : say("All day / flexible", "Todo el día / flexible")}
                    {item.provider && item.provider !== "manual" ? ` · ${item.provider}` : ""}
                    {item.delegateTo ? ` · → ${item.delegateTo}` : ""}
                    {item.rescheduledTo ? ` · → ${item.rescheduledTo}` : ""}
                  </p>
                </div>
                <Badge className={meta.tone}>{language === "es" ? meta.es : meta.en}</Badge>
              </div>

              <div className="mt-2 max-w-xs"><Select aria-label={say("Life area for "+item.title,"Área de vida para "+item.title)} value={item.lifeAreaId||""} onChange={e=>onChange(updateDayItem(state,day,item.id,{lifeAreaId:e.target.value}))}><option value="">{say("No life area","Sin área de vida")}</option>{areas.filter(a=>!a.archived||a.id===item.lifeAreaId).map(a=><option key={a.id} value={a.id}>{areaLabel(a,language)}</option>)}</Select></div>
              {!isEditingThis ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant={decision === "commit" ? "default" : "outline"} onClick={() => commitItem(item)}>
                    <Check size={14} /> {say("Commit", "Me comprometo")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing({ id: item.id, mode: "delegate", value: item.delegateTo || "" })}
                  >
                    <Forward size={14} /> {say("Delegate", "Delegar")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing({ id: item.id, mode: "reschedule", value: day, time: "" })}
                  >
                    <CalendarClock size={14} /> {say("Move date", "Cambiar fecha")}
                  </Button>
                </div>
              ) : editing.mode === "delegate" ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Input
                    className="flex-1 min-w-[160px]"
                    value={editing.value}
                    onChange={e => setEditing({ ...editing, value: e.target.value })}
                    placeholder={say("Who will handle it?", "¿A quién se delega?")}
                  />
                  <Button size="sm" onClick={() => confirmDelegate(item)}>{say("Save", "Guardar")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>{say("Cancel", "Cancelar")}</Button>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Input
                    type="date"
                    value={editing.value}
                    onChange={e => setEditing({ ...editing, value: e.target.value })}
                    min={day}
                  />
                  <Input
                    type="time"
                    value={editing.time}
                    onChange={e => setEditing({ ...editing, time: e.target.value })}
                  />
                  <Button size="sm" disabled={busy} onClick={() => confirmReschedule(item)}>
                    {say("Reschedule", "Reprogramar")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>{say("Cancel", "Cancelar")}</Button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <form onSubmit={handleAddManual} className="mt-4 grid gap-2 sm:grid-cols-[1fr_180px_auto]">
        <Input
          value={manualTitle}
          onChange={e => setManualTitle(e.target.value)}
          placeholder={say("Add a meeting or task for today…", "Añade una junta o pendiente de hoy…")}
          aria-label={say("Add task", "Añadir pendiente")}
        />
        <Select aria-label={say("Life area","Área de vida")} value={manualArea} onChange={e=>setManualArea(e.target.value)}><option value="">{say("No life area","Sin área de vida")}</option>{areas.filter(a=>!a.archived).map(a=><option key={a.id} value={a.id}>{areaLabel(a,language)}</option>)}</Select><Button type="submit" variant="outline" size="icon" aria-label={say("Add", "Añadir")}>
          <Plus size={18} />
        </Button>
      </form>
    </Card>
  );
}
