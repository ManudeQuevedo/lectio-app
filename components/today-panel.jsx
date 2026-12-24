"use client";
import { useState } from "react";
import { CalendarDays, Check, Forward, CalendarClock, Plus } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { lifeAreasOf,areaLabel,LIFE_COLORS } from "@/lib/personal-reset";
import { Input,Select } from "@/components/ui/input";
import { usePreferences } from "@/components/preferences";
import { formatEventTime } from "@/lib/calendar";
import { getPersonalDayPlan, updateDayItem, addManualDayItem } from "@/lib/life-growth";

const DECISION_META = {
  pending: { es: "Por decidir", en: "Undecided", tone: "bg-muted text-muted-foreground" },
  commit: { es: "Me comprometo", en: "Committed", tone: "bg-secondary text-primary" },
  delegate: { es: "Delegar", en: "Delegate", tone: "bg-muted text-foreground" },
  reschedule: { es: "Reprogramado", en: "Rescheduled", tone: "bg-muted text-foreground" }
};

export default function TodayPanel({ state, onChange, day, onNotify }) {
  const { language } = usePreferences();
  const say = (en, es) => (language === "es" ? es : en);
  const locale = language === "es" ? "es-MX" : "en-US";

  const [manualTitle, setManualTitle] = useState("");
  const [manualArea,setManualArea]=useState("");
  const areas=lifeAreasOf(state);
  const [editing, setEditing] = useState(null); // { id, mode: 'delegate' | 'reschedule', value, time }

  const items = getPersonalDayPlan(state, day);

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

  function confirmReschedule(item) {
    const newDate = String(editing?.value || "").trim();
    if (!newDate || newDate < day) return;
    const newTime = String(editing?.time || "").trim();
    onChange(updateDayItem(state, day, item.id, {
      decision: "reschedule",
      rescheduledTo: newTime ? `${newDate} ${newTime}` : newDate
    }));
    setEditing(null);
    onNotify?.(say("Rescheduled in your plan.", "Reprogramado en tu plan."));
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
      </div>

      <p className="mb-4 font-serif text-[0.98rem] text-muted-foreground">
        {say(
          "Which personal tasks will you commit to today, delegate, or move to another day?",
          "¿A cuáles te comprometes hoy, cuáles decides delegar y cuáles prefieres mover a otro momento o día?"
        )}
      </p>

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
                  <Button size="sm" onClick={() => confirmReschedule(item)}>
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
          placeholder={say("Add a personal task for today…", "Añade un pendiente personal de hoy…")}
          aria-label={say("Add task", "Añadir pendiente")}
        />
        <Select aria-label={say("Life area","Área de vida")} value={manualArea} onChange={e=>setManualArea(e.target.value)}><option value="">{say("No life area","Sin área de vida")}</option>{areas.filter(a=>!a.archived).map(a=><option key={a.id} value={a.id}>{areaLabel(a,language)}</option>)}</Select><Button type="submit" variant="outline" size="icon" aria-label={say("Add", "Añadir")}>
          <Plus size={18} />
        </Button>
      </form>
    </Card>
  );
}
