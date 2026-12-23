// Pure, framework-free domain helpers for:
// - Onboarding & relationship/marital status
// - Daily calendar triage (commit / delegate / reschedule)
// - Thoughtful, realistic personal & relationship commitments
// - Year-in-review ("Wrapped" style) recap computed from real app data
//
// Everything lives inside the existing encrypted `lectio_account_state` JSON
// under optional keys (`profile`, `dayPlans`, `commitments`, `yearNotes`) so
// zero plaintext leaves the browser and older snapshots stay 100% compatible.

export const MARITAL_STATUSES = [
  { id: "single", label: "Soltero/a" },
  { id: "married", label: "Casado/a" },
  { id: "union", label: "Unión libre" },
  { id: "widowed", label: "Viudo/a" }
];

export const MARITAL_STATUS_IDS = MARITAL_STATUSES.map(x => x.id);

export const TRIAGE_DECISIONS = ["pending", "commit", "delegate", "reschedule"];

export const COMMITMENT_AREAS = [
  { id: "personal", label: "Crecimiento personal" },
  { id: "health", label: "Salud y descanso" },
  { id: "partner", label: "Pareja" },
  { id: "children", label: "Hijos y crianza" },
  { id: "family", label: "Familia" },
  { id: "friends", label: "Amistades y comunidad" },
  { id: "work", label: "Vocación y trabajo" }
];

export const COMMITMENT_AREA_IDS = COMMITMENT_AREAS.map(x => x.id);

/** Suggest relevant relationship areas based on marital status (user can always choose any). */
export function suggestedAreas(maritalStatus) {
  const base = ["personal", "health", "family", "friends", "work"];
  if (maritalStatus === "married" || maritalStatus === "union") {
    return ["partner", "children", ...base];
  }
  if (maritalStatus === "widowed") {
    return ["children", "family", "personal", "health", "friends", "work"];
  }
  return base;
}

export function validProfile(p) {
  if (p === undefined || p === null) return true;
  if (typeof p !== "object") return false;
  if (p.maritalStatus !== undefined && p.maritalStatus !== null && p.maritalStatus !== "" && !MARITAL_STATUS_IDS.includes(p.maritalStatus)) {
    return false;
  }
  if (p.onboardingDone !== undefined && typeof p.onboardingDone !== "boolean") return false;
  if (p.hasChildren !== undefined && typeof p.hasChildren !== "boolean") return false;
  return true;
}

export function needsOnboarding(state) {
  return !state?.profile?.onboardingDone;
}

export function saveProfile(state, { maritalStatus, hasChildren, onboardingDone = true }) {
  if (maritalStatus && !MARITAL_STATUS_IDS.includes(maritalStatus)) {
    throw Error("Selecciona un estado social válido.");
  }
  return {
    ...state,
    profile: {
      ...(state.profile || {}),
      maritalStatus: maritalStatus || null,
      hasChildren: Boolean(hasChildren),
      onboardingDone: Boolean(onboardingDone),
      updatedAt: new Date().toISOString()
    }
  };
}

/** Daily calendar triage records keyed by YYYY-MM-DD */
export function validDayPlans(dayPlans) {
  if (dayPlans === undefined || dayPlans === null) return true;
  if (typeof dayPlans !== "object" || Array.isArray(dayPlans)) return false;
  for (const [day, items] of Object.entries(dayPlans)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(items)) return false;
    for (const item of items) {
      if (!item || typeof item.id !== "string" || typeof item.title !== "string") return false;
      if (!TRIAGE_DECISIONS.includes(item.decision || "pending")) return false;
    }
  }
  return true;
}

export function getDayPlan(state, day) {
  const list = state?.dayPlans?.[day];
  return Array.isArray(list) ? list : [];
}

/** External imports remain in legacy snapshots, but are excluded from the web agenda. */
export function getPersonalDayPlan(state, day) {
  return getDayPlan(state, day).filter(item => item && (!item.provider || item.provider === "manual"));
}

/**
 * Merges freshly fetched calendar events with any existing user triage decisions
 * for `day` so committing/delegating/rescheduling is never overwritten on refresh.
 */
export function mergeDayEvents(existingItems = [], calendarEvents = []) {
  const byId = new Map(existingItems.map(item => [item.id, item]));
  const merged = [];
  for (const ev of calendarEvents) {
    const prev = byId.get(ev.id);
    if (prev) {
      merged.push({
        ...prev,
        title: ev.title,
        start: ev.start,
        end: ev.end,
        allDay: Boolean(ev.allDay),
        provider: ev.provider || prev.provider,
        calendarId: ev.calendarId || prev.calendarId
      });
      byId.delete(ev.id);
    } else {
      merged.push({
        id: ev.id,
        eventId: ev.eventId || ev.id,
        calendarId: ev.calendarId || "primary",
        provider: ev.provider || "manual",
        title: String(ev.title || "Sin título").slice(0, 200),
        start: ev.start || null,
        end: ev.end || null,
        allDay: Boolean(ev.allDay),
        decision: "pending",
        delegateTo: "",
        rescheduledTo: "",
        note: ""
      });
    }
  }
  // Preserve manual items (or items already acted upon)
  for (const leftover of byId.values()) {
    if (leftover.provider === "manual" || leftover.decision !== "pending") {
      merged.push(leftover);
    }
  }
  return merged.sort((a, b) => String(a.start || "9999").localeCompare(String(b.start || "9999")));
}

export function updateDayItem(state, day, itemId, patch) {
  const current = getDayPlan(state, day);
  const next = current.map(item => (item.id === itemId ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item));
  return { ...state, dayPlans: { ...(state.dayPlans || {}), [day]: next } };
}

export function addManualDayItem(state, day, { title, start = null, end = null, lifeAreaId = "" }) {
  const clean = String(title || "").trim();
  if (!clean) throw Error("Escribe el pendiente.");
  const item = {
    id: "manual:" + crypto.randomUUID(),
    eventId: null,
    calendarId: null,
    provider: "manual",
    title: clean.slice(0, 200),
    lifeAreaId,
    start,
    end,
    allDay: !start,
    decision: "pending",
    delegateTo: "",
    rescheduledTo: "",
    note: ""
  };
  const current = getDayPlan(state, day);
  return { ...state, dayPlans: { ...(state.dayPlans || {}), [day]: [...current, item] } };
}

export function setDayPlan(state, day, items) {
  return { ...state, dayPlans: { ...(state.dayPlans || {}), [day]: items } };
}

/**
 * Thoughtful, realistic commitments (anti-hype New Year's resolutions).
 * Forces intention: why it matters, smallest realistic step, and what to let go / adjust.
 */
export function validCommitments(commitments) {
  if (commitments === undefined || commitments === null) return true;
  if (!Array.isArray(commitments)) return false;
  return commitments.every(
    c =>
      c &&
      typeof c.id === "string" &&
      COMMITMENT_AREA_IDS.includes(c.area) &&
      typeof c.title === "string" &&
      c.title.trim().length > 0 &&
      typeof c.why === "string" &&
      typeof c.smallStep === "string"
  );
}

export function saveCommitment(state, values, editingId = null) {
  const area = COMMITMENT_AREA_IDS.includes(values.area) ? values.area : "personal";
  const title = String(values.title || "").trim();
  const why = String(values.why || "").trim();
  const smallStep = String(values.smallStep || "").trim();
  const obstacle = String(values.obstacle || "").trim();
  const person = String(values.person || "").trim();
  const cadence = ["weekly", "monthly", "gentle"].includes(values.cadence) ? values.cadence : "weekly";

  if (title.length < 4 || title.length > 140) {
    throw Error("Describe un compromiso concreto y realista (4–140 caracteres).");
  }
  if (why.length < 10) {
    throw Error("Explica brevemente por qué este compromiso importa para ti.");
  }
  if (smallStep.length < 6) {
    throw Error("Define el paso más pequeño y realista con el que empezarás.");
  }

  const list = Array.isArray(state.commitments) ? state.commitments : [];
  const todayIso = new Date().toISOString().slice(0, 10);
  if (editingId) {
    return {
      ...state,
      commitments: list.map(c =>
        c.id === editingId
          ? { ...c, area, title, why, smallStep, obstacle, person, cadence, updatedAt: todayIso }
          : c
      )
    };
  }
  const activeCount = list.filter(c => !c.archived).length;
  if (activeCount >= 5) {
    throw Error("Mantén máximo 5 compromisos activos para cuidar tu enfoque y no saturarte.");
  }
  const item = {
    id: crypto.randomUUID(),
    area,
    title,
    why,
    smallStep,
    obstacle,
    person,
    cadence,
    year: Number(values.year) || new Date().getFullYear(),
    checkins: [],
    archived: false,
    createdAt: todayIso
  };
  return { ...state, commitments: [...list, item] };
}

export function addCommitmentCheckin(state, id, { reflection, feeling = "steady", date = new Date().toISOString().slice(0, 10) }) {
  const clean = String(reflection || "").trim();
  if (clean.length < 5) throw Error("Escribe una breve nota de cómo te fue.");
  const validFeeling = ["growing", "steady", "needs_care"].includes(feeling) ? feeling : "steady";
  const list = Array.isArray(state.commitments) ? state.commitments : [];
  return {
    ...state,
    commitments: list.map(c =>
      c.id === id
        ? { ...c, checkins: [...(Array.isArray(c.checkins) ? c.checkins : []), { id: crypto.randomUUID(), date, feeling: validFeeling, reflection: clean.slice(0, 600) }] }
        : c
    )
  };
}

export function toggleArchiveCommitment(state, id) {
  const list = Array.isArray(state.commitments) ? state.commitments : [];
  return {
    ...state,
    commitments: list.map(c => (c.id === id ? { ...c, archived: !c.archived } : c))
  };
}

export function deleteCommitment(state, id) {
  const list = Array.isArray(state.commitments) ? state.commitments : [];
  return { ...state, commitments: list.filter(c => c.id !== id) };
}

/** Year-end gratitude notes (written by the user) */
export function validYearNotes(notes) {
  if (notes === undefined || notes === null) return true;
  if (typeof notes !== "object" || Array.isArray(notes)) return false;
  return Object.entries(notes).every(([year, val]) => /^\d{4}$/.test(year) && val && typeof val === "object");
}

export function saveYearNote(state, year, { gratitude = "", highlight = "", nextFocus = "" }) {
  const key = String(year);
  return {
    ...state,
    yearNotes: {
      ...(state.yearNotes || {}),
      [key]: {
        gratitude: String(gratitude || "").trim().slice(0, 2000),
        highlight: String(highlight || "").trim().slice(0, 1000),
        nextFocus: String(nextFocus || "").trim().slice(0, 1000),
        updatedAt: new Date().toISOString()
      }
    }
  };
}

/**
 * Computes a Spotify-Wrapped-style annual recap purely from the user's real
 * reading sessions, reflections, daily calendar triage and commitments.
 */
export function computeYearRecap(state, year = new Date().getFullYear()) {
  const prefix = `${year}-`;
  const sessions = (state?.sessions || []).filter(s => typeof s.date === "string" && s.date.startsWith(prefix));
  const entries = (state?.entries || []).filter(e => typeof e.date === "string" && e.date.startsWith(prefix));
  const pages = sessions.reduce((sum, s) => sum + (s.pages || 0), 0);
  const minutes = sessions.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
  const activeDaySet = new Set(sessions.map(s => s.date));

  const months = Array.from({ length: 12 }, (_, m) => ({
    month: m,
    pages: 0,
    sessions: 0,
    reflections: 0
  }));
  for (const s of sessions) {
    const m = Number(s.date.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) {
      months[m].pages += s.pages || 0;
      months[m].sessions += 1;
    }
  }
  for (const e of entries) {
    const m = Number(e.date.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) months[m].reflections += 1;
  }

  // Category distribution
  const booksById = new Map((state?.books || []).map(b => [b.id, b]));
  const pagesByBook = new Map();
  for (const s of sessions) {
    pagesByBook.set(s.bookId, (pagesByBook.get(s.bookId) || 0) + (s.pages || 0));
  }
  const categories = new Map();
  for (const [bookId, p] of pagesByBook.entries()) {
    const b = booksById.get(bookId);
    const cat = b?.category || "Otro";
    categories.set(cat, (categories.get(cat) || 0) + p);
  }
  const topCategories = [...categories.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, count]) => ({ category, pages: count }));

  // Longest streak within the year
  const sortedDays = [...activeDaySet].sort();
  let bestYearStreak = 0;
  let currentRun = 0;
  let prevTime = null;
  for (const d of sortedDays) {
    const t = Date.parse(d + "T00:00:00Z");
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      currentRun += 1;
    } else {
      currentRun = 1;
    }
    bestYearStreak = Math.max(bestYearStreak, currentRun);
    prevTime = t;
  }

  // Daily triage stats for the year
  let committed = 0;
  let delegated = 0;
  let rescheduled = 0;
  let pending = 0;
  for (const [day, items] of Object.entries(state?.dayPlans || {})) {
    if (!day.startsWith(prefix) || !Array.isArray(items)) continue;
    for (const item of items) {
      if (item.decision === "commit") committed++;
      else if (item.decision === "delegate") delegated++;
      else if (item.decision === "reschedule") rescheduled++;
      else pending++;
    }
  }

  // Commitments stats
  const commitments = (state?.commitments || []).filter(c => c.year === year || !c.archived);
  const checkinsThisYear = commitments.flatMap(c =>
    (c.checkins || []).filter(ch => typeof ch.date === "string" && ch.date.startsWith(prefix)).map(ch => ({ ...ch, area: c.area, title: c.title }))
  );

  // What improved vs what needs care (derived honestly from data)
  const improved = [];
  const needsWork = [];

  if (pages > 0) improved.push({ key: "pages", value: pages });
  if (entries.length >= 3) improved.push({ key: "reflections", value: entries.length });
  if (bestYearStreak >= 5) improved.push({ key: "streak", value: bestYearStreak });
  if (delegated + rescheduled >= 3) improved.push({ key: "intentional_days", value: delegated + rescheduled });
  if (checkinsThisYear.some(c => c.feeling === "growing")) {
    improved.push({
      key: "growing_commitments",
      value: checkinsThisYear.filter(c => c.feeling === "growing").length
    });
  }

  // Second half vs first half reading trend
  const firstHalf = months.slice(0, 6).reduce((a, m) => a + m.pages, 0);
  const secondHalf = months.slice(6).reduce((a, m) => a + m.pages, 0);
  if (secondHalf > firstHalf && firstHalf > 0) {
    improved.push({ key: "momentum_up", value: Math.round(((secondHalf - firstHalf) / firstHalf) * 100) });
  } else if (secondHalf < firstHalf && firstHalf > 0) {
    needsWork.push({ key: "momentum_down", value: Math.round(((firstHalf - secondHalf) / firstHalf) * 100) });
  }

  if (activeDaySet.size > 0 && activeDaySet.size < 30) needsWork.push({ key: "consistency", value: activeDaySet.size });
  if (pages > 100 && entries.length === 0) needsWork.push({ key: "reflection_gap", value: pages });
  if (pending > committed && pending >= 3) needsWork.push({ key: "triage_pending", value: pending });
  const needsCareCommitments = checkinsThisYear.filter(c => c.feeling === "needs_care");
  if (needsCareCommitments.length > 0) {
    needsWork.push({ key: "commitments_care", value: needsCareCommitments.length });
  }

  const bestMonth = months.reduce((best, m) => (m.pages > best.pages ? m : best), months[0]);
  const note = state?.yearNotes?.[String(year)] || { gratitude: "", highlight: "", nextFocus: "" };

  return {
    year,
    pages,
    minutes,
    activeDays: activeDaySet.size,
    sessionsCount: sessions.length,
    reflectionsCount: entries.length,
    booksCompleted: (state?.books || []).filter(b => b.status === "done").length,
    bestYearStreak,
    bestMonth: bestMonth.pages > 0 ? bestMonth : null,
    months,
    topCategories,
    triage: { committed, delegated, rescheduled, pending },
    // Commitments now live in `life.commitments`; merged legacy ones share their id.
    commitmentsCount: new Set([...commitments, ...(state?.life?.commitments || []).filter(c => ["active", "paused"].includes(c.status) || c.last?.startsWith(prefix))].map(c => c.id)).size,
    checkinsCount: checkinsThisYear.length,
    improved,
    needsWork,
    note
  };
}
