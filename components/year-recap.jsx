"use client";
import { useState } from "react";
import { Sparkles, TrendingUp, Heart, Sprout } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { usePreferences } from "@/components/preferences";
import { computeYearRecap, saveYearNote } from "@/lib/life-growth";
import { monthAbbreviation } from "@/lib/dates";

export default function YearRecap({ state, onChange, year = new Date().getFullYear(), onNotify, reading = true }) {
  const { language } = usePreferences();
  const say = (en, es) => (language === "es" ? es : en);
  const recap = computeYearRecap(state, year);
  const [gratitude, setGratitude] = useState(recap.note.gratitude || "");
  const [highlight, setHighlight] = useState(recap.note.highlight || "");
  const [nextFocus, setNextFocus] = useState(recap.note.nextFocus || "");

  const monthName = m =>
    new Date(year, m, 1).toLocaleDateString(language === "es" ? "es-MX" : "en-US", { month: "short" });

  function saveNotes(e) {
    e.preventDefault();
    onChange(saveYearNote(state, year, { gratitude, highlight, nextFocus }));
    onNotify?.(say("Year reflection saved.", "Reflexión anual guardada."));
  }

  function labelImproved(item) {
    if (item.key === "pages") return say(`Read ${item.value} pages`, `Leíste ${item.value} páginas`);
    if (item.key === "reflections") return say(`Wrote ${item.value} deep reflections`, `Escribiste ${item.value} reflexiones`);
    if (item.key === "streak") return say(`Best streak: ${item.value} days`, `Mejor racha: ${item.value} días`);
    if (item.key === "intentional_days") return say(`Delegated or rescheduled ${item.value} items thoughtfully`, `Delegaste o reprogramaste ${item.value} pendientes con intención`);
    if (item.key === "growing_commitments") return say(`${item.value} commitment check-ins moving forward`, `${item.value} seguimientos de compromisos con avance`);
    if (item.key === "momentum_up") return say(`Reading pace grew +${item.value}% in the second half`, `Tu ritmo creció +${item.value}% en la segunda mitad del año`);
    return "";
  }

  function labelNeedsWork(item) {
    if (item.key === "momentum_down") return say(`Pace softened by ${item.value}% in the second half`, `Tu ritmo bajó ${item.value}% en la segunda mitad`);
    if (item.key === "consistency") return item.value===0?say("Your year is just beginning. Record a day when you are ready.","Tu año apenas comienza. Registra un día cuando estés listo."):say(`Active ${item.value} days — gentle room to grow consistency`, `${item.value} días activos — oportunidad para ganar constancia sin presión`);
    if (item.key === "reflection_gap") return say(`You read ${item.value} pages without reflections yet`, `Leíste ${item.value} páginas aún sin reflexiones`);
    if (item.key === "triage_pending") return say(`${item.value} daily items remained undecided`, `${item.value} pendientes diarios quedaron sin decidir`);
    if (item.key === "commitments_care") return say(`${item.value} relationship/personal check-ins asked for extra care`, `${item.value} seguimientos pidieron cuidado extra`);
    return "";
  }

  const maxMonthPages = Math.max(1, ...recap.months.map(m => m.pages));

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles size={19} className="text-primary" />
          <h2 className="editorial-title text-[1.4rem] sm:text-[1.6rem]">
            {say(`Your ${year} in review`, `Tu año ${year} en perspectiva`)}
          </h2>
        </div>
      </div>

      {reading && <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[2px] bg-secondary p-3">
          <p className="text-xs text-muted-foreground">{say("Pages read", "Páginas")}</p>
          <p className="mt-1 font-sans text-2xl font-semibold font-tabular">{recap.pages}</p>
        </div>
        <div className="rounded-[2px] bg-secondary p-3">
          <p className="text-xs text-muted-foreground">{say("Active days", "Días activos")}</p>
          <p className="mt-1 font-sans text-2xl font-semibold font-tabular">{recap.activeDays}</p>
        </div>
        <div className="rounded-[2px] bg-secondary p-3">
          <p className="text-xs text-muted-foreground">{say("Reflections", "Reflexiones")}</p>
          <p className="mt-1 font-sans text-2xl font-semibold font-tabular">{recap.reflectionsCount}</p>
        </div>
        {recap.bestYearStreak>=5&&<div className="rounded-[2px] bg-secondary p-3">
          <p className="text-xs text-muted-foreground">{say("Best streak", "Mejor racha")}</p>
          <p className="mt-1 font-sans text-2xl font-semibold font-tabular">{recap.bestYearStreak}d</p>
        </div>}
      </div>

      {/* Mini monthly rhythm chart */}
      <div className="mt-5">
        <p className="mb-2 text-xs font-medium text-muted-foreground">{say("Monthly reading rhythm", "Ritmo mensual de lectura")}</p>
        <div className="grid grid-cols-12 items-end gap-1 h-20">
          {recap.months.map(m => (
            <div key={m.month} className="flex flex-col items-center gap-1 h-full justify-end">
              <div
                className="w-full rounded-t-[2px] bg-primary/80 transition-all"
                style={{ height: `${Math.max(4, Math.round((m.pages / maxMonthPages) * 100))}%` }}
                title={`${monthName(m.month)}: ${m.pages}`}
              />
              <span className="text-[10px] text-muted-foreground">{monthAbbreviation(m.month, language)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-[2px] border border-border p-4">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <TrendingUp size={16} className="text-primary" />
            {say("What improved", "Qué mejoraste")}
          </h3>
          {recap.improved.length ? (
            <ul className="grid gap-1.5 text-sm">
              {recap.improved.map(i => <li key={i.key}>· {labelImproved(i)}</li>)}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{say("Keep logging your reading and days to see patterns emerge.", "Sigue registrando tus lecturas y días para ver tu avance.")}</p>
          )}
        </div>

        <div className="rounded-[2px] border border-border p-4">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Sprout size={16} className="text-primary" />
            {say("What needs care", "Qué necesita cuidado")}
          </h3>
          {recap.needsWork.length ? (
            <ul className="grid gap-1.5 text-sm">
              {recap.needsWork.map(i => <li key={i.key}>· {labelNeedsWork(i)}</li>)}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{say("Everything looks balanced right now.", "Todo se ve equilibrado por ahora.")}</p>
          )}
        </div>
      </div>

      </>}

      {/* User-entered gratitude & closing reflection */}
      <form onSubmit={saveNotes} className="mt-6 grid gap-3 border-t border-border pt-5">
        <h3 className="flex items-center gap-2 font-serif text-lg font-medium">
          <Heart size={18} className="text-primary" />
          {say(`What I am grateful for in ${year}`, `Lo que agradezco de ${year}`)}
        </h3>
        <Textarea
          value={gratitude}
          onChange={e => setGratitude(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder={say("People, moments, quiet wins, lessons…", "Personas, momentos, aprendizajes, pequeños logros…")}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {say("Most meaningful moment", "Momento más significativo")}
            <Textarea value={highlight} onChange={e => setHighlight(e.target.value)} rows={2} maxLength={1000} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {say("What I want to care for next year", "Qué quiero cuidar el próximo año")}
            <Textarea value={nextFocus} onChange={e => setNextFocus(e.target.value)} rows={2} maxLength={1000} />
          </label>
        </div>
        <div className="flex justify-end">
          <Button type="submit">{say("Save year reflection", "Guardar reflexión anual")}</Button>
        </div>
      </form>
    </Card>
  );
}
