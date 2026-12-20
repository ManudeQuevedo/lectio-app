"use client";
import { useState } from "react";
import { HeartHandshake, Plus, Archive, Trash2, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea, Select } from "@/components/ui/input";
import { usePreferences } from "@/components/preferences";
import {
  COMMITMENT_AREAS,
  suggestedAreas,
  saveCommitment,
  addCommitmentCheckin,
  toggleArchiveCommitment,
  deleteCommitment
} from "@/lib/life-growth";

const AREAS_EN = {
  personal: "Personal growth",
  health: "Health & rest",
  partner: "Partner",
  children: "Children & parenting",
  family: "Family",
  friends: "Friends & community",
  work: "Work & vocation"
};

const FEELINGS = [
  { id: "growing", es: "Avanzando bien", en: "Growing well" },
  { id: "steady", es: "Sostenido", en: "Steady" },
  { id: "needs_care", es: "Necesita cuidado", en: "Needs care" }
];

export default function CommitmentsPanel({ state, onChange, onNotify }) {
  const { language } = usePreferences();
  const say = (en, es) => (language === "es" ? es : en);

  const [formOpen, setFormOpen] = useState(false);
  const [checkinId, setCheckinId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);

  const maritalStatus = state?.lifeContext?.maritalStatus || state?.profile?.maritalStatus || null;
  const orderedIds = suggestedAreas(maritalStatus);
  const orderedAreas = [
    ...orderedIds.map(id => COMMITMENT_AREAS.find(a => a.id === id)).filter(Boolean),
    ...COMMITMENT_AREAS.filter(a => !orderedIds.includes(a.id))
  ];
  const areaLabel = id => {
    if (language === "es") return COMMITMENT_AREAS.find(a => a.id === id)?.label || id;
    return AREAS_EN[id] || id;
  };

  const all = Array.isArray(state?.commitments) ? state.commitments : [];
  const visible = all.filter(c => (showArchived ? c.archived : !c.archived));

  function handleCreate(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      onChange(saveCommitment(state, f));
      setFormOpen(false);
      onNotify?.(say("Commitment saved.", "Compromiso guardado."));
    } catch (err) {
      onNotify?.(err.message);
    }
  }

  function handleCheckin(e, id) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      onChange(addCommitmentCheckin(state, id, f));
      setCheckinId(null);
      onNotify?.(say("Check-in saved.", "Seguimiento guardado."));
    } catch (err) {
      onNotify?.(err.message);
    }
  }

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <HeartHandshake size={19} className="text-primary" />
          <h2 className="editorial-title text-[1.4rem] sm:text-[1.6rem]">
            {say("Thoughtful commitments", "Compromisos con intención")}
          </h2>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setShowArchived(v => !v)}>
            {showArchived ? say("Active", "Activos") : say("Archived", "Archivados")}
          </Button>
          {!showArchived && (
            <Button size="sm" variant="outline" onClick={() => setFormOpen(v => !v)}>
              <Plus size={15} /> {say("New", "Nuevo")}
            </Button>
          )}
        </div>
      </div>

      <p className="mb-4 font-serif text-[0.98rem] text-muted-foreground">
        {say(
          "Not unrealistic New Year's resolutions. Up to 5 careful, well-thought commitments across personal life and the relationships that matter most.",
          "No son las típicas metas irreales de año nuevo. Hasta 5 compromisos cuidadosos y bien pensados en áreas personales y en tus relaciones más importantes."
        )}
      </p>

      {formOpen && (
        <form onSubmit={handleCreate} className="mb-5 grid gap-3 rounded-[2px] border border-border bg-muted/40 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              {say("Area", "Área")}
              <Select name="area" defaultValue={orderedAreas[0]?.id || "personal"}>
                {orderedAreas.map(a => (
                  <option key={a.id} value={a.id}>{areaLabel(a.id)}</option>
                ))}
              </Select>
            </label>
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              {say("With whom? (optional)", "¿Con quién? (opcional)")}
              <Input name="person" maxLength={80} placeholder={say("e.g. my partner, my kids, myself", "ej. mi pareja, mis hijos, conmigo")} />
            </label>
          </div>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {say("Commitment (specific and realistic)", "Compromiso (concreto y realista)")}
            <Input name="title" required minLength={4} maxLength={140} placeholder={say("e.g. Unhurried dinner with my partner once a week", "ej. Cenar sin prisa con mi pareja una vez por semana")} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {say("Why does this truly matter right now?", "¿Por qué importa de verdad en esta etapa?")}
            <Textarea name="why" required minLength={10} rows={2} placeholder={say("Be honest and gentle with yourself.", "Sé honesto/a y cuidadoso/a contigo.")} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {say("Smallest realistic step", "El paso más pequeño y realista")}
            <Input name="smallStep" required minLength={6} placeholder={say("Something you can do even on a busy week.", "Algo alcanzable incluso en una semana difícil.")} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {say("What could get in the way? (optional)", "¿Qué imprevisto podría dificultarlo? (opcional)")}
            <Input name="obstacle" placeholder={say("And how will you respond with grace?", "Y cómo responderás sin castigarte.")} />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setFormOpen(false)}>{say("Cancel", "Cancelar")}</Button>
            <Button type="submit" size="sm">{say("Save commitment", "Guardar compromiso")}</Button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <p className="rounded-[2px] border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {showArchived
            ? say("No archived commitments yet.", "Aún no hay compromisos archivados.")
            : say("Choose one small, meaningful area to care for first.", "Elige primero un área pequeña y significativa que quieras cuidar.")}
        </p>
      ) : (
        <div className="grid gap-3">
          {visible.map(c => {
            const last = (c.checkins || []).at(-1);
            return (
              <div key={c.id} className="rounded-[2px] border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Badge>{areaLabel(c.area)}</Badge>
                      {c.person && <span className="text-xs text-muted-foreground">{c.person}</span>}
                    </div>
                    <p className="font-serif text-lg font-medium leading-snug">{c.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{c.why}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      <strong>{say("Small step:", "Primer paso:")}</strong> {c.smallStep}
                    </p>
                    {last && (
                      <p className="mt-2 rounded-[2px] bg-secondary px-3 py-2 text-xs text-secondary-foreground">
                        {last.date} · {last.reflection}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    {!c.archived && (
                      <Button size="icon" variant="ghost" aria-label={say("Check in", "Seguimiento")} onClick={() => setCheckinId(checkinId === c.id ? null : c.id)}>
                        <CheckCircle2 size={16} />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" aria-label={say("Archive", "Archivar")} onClick={() => onChange(toggleArchiveCommitment(state, c.id))}>
                      <Archive size={16} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive"
                      aria-label={say("Delete", "Eliminar")}
                      onClick={() => {
                        if (confirm(say("Delete this commitment?", "¿Eliminar este compromiso?"))) {
                          onChange(deleteCommitment(state, c.id));
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>

                {checkinId === c.id && (
                  <form onSubmit={e => handleCheckin(e, c.id)} className="mt-3 grid gap-2 border-t border-border pt-3">
                    <Select name="feeling" defaultValue="steady">
                      {FEELINGS.map(fl => (
                        <option key={fl.id} value={fl.id}>{language === "es" ? fl.es : fl.en}</option>
                      ))}
                    </Select>
                    <Textarea name="reflection" required minLength={5} rows={2} placeholder={say("How did it go gently?", "¿Cómo te sentiste con este compromiso?")} />
                    <div className="flex justify-end gap-2">
                      <Button type="button" size="sm" variant="ghost" onClick={() => setCheckinId(null)}>{say("Cancel", "Cancelar")}</Button>
                      <Button type="submit" size="sm">{say("Save note", "Guardar nota")}</Button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
