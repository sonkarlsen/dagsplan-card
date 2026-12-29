// Ren logikk uten skjerm: hvilke dager, rader og kolonner en hendelse havner i.
import { addDays, dayKey, daysBetween, startOfDay } from "./date.js";

/** Siste dag hendelsen faktisk berører. En hendelse som slutter 00:00 berører ikke neste dag. */
export const lastDay = (e) => startOfDay(new Date(Math.max(e.start.getTime(), e.end.getTime() - 1)));
export const spanDays = (e) => daysBetween(e.start, lastDay(e)) + 1;
/** Vises som stripe øverst: heldags, eller varer minst et døgn. */
export const isBanner = (e) => e.allDay || e.end - e.start >= 864e5;

/** Slår sammen samme hendelse fra flere kalendere, og sorterer. */
export function collect(sources, { merge }) {
  const out = [];
  const seen = new Map();
  // Hver kalender har sin egen kopi. Alle må endres når hendelsen endres.
  const copy = (e, cal) => ({ entity: cal.entity, uid: e.uid, recurrence_id: e.recurrence_id });
  for (const { cal, events } of sources) {
    for (const e of events) {
      const id = merge ? `${e.summary.toLowerCase()}|${+e.start}|${+e.end}` : null;
      const twin = id && seen.get(id);
      if (twin) {
        if (!twin.cals.includes(cal)) twin.cals.push(cal), twin.copies.push(copy(e, cal));
        if (!twin.location) twin.location = e.location;
        if (!twin.description) twin.description = e.description;
        continue;
      }
      const ev = { ...e, cals: [cal], copies: [copy(e, cal)] };
      if (id) seen.set(id, ev);
      out.push(ev);
    }
  }
  return out.sort((a, b) => a.start - b.start || (b.allDay ? 1 : 0) - (a.allDay ? 1 : 0) || b.end - a.end || a.summary.localeCompare(b.summary));
}

/** Kart fra dag til hendelser, med heldags øverst. */
export function byDay(events) {
  const map = new Map();
  for (const e of events) {
    const n = Math.min(spanDays(e), 400);
    for (let i = 0; i < n; i++) {
      const k = dayKey(addDays(e.start, i));
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(e);
    }
  }
  for (const list of map.values()) list.sort((a, b) => isBanner(b) - isBanner(a) || a.start - b.start);
  return map;
}

/** Striper for en rekke dager, vanligvis en uke: kolonne, bredde og bane. */
export function weekBars(events, weekStart, count = 7) {
  const weekEnd = addDays(weekStart, count - 1);
  const lanes = [];
  const bars = [];
  // En kveld som varer til over midnatt hører til dagen den begynner.
  const last = (e) => (isBanner(e) ? lastDay(e) : startOfDay(e.start));
  const inWeek = events
    .filter((e) => startOfDay(e.start) <= weekEnd && last(e) >= weekStart)
    .map((e) => {
      const from = Math.max(0, daysBetween(weekStart, e.start));
      const to = Math.min(count - 1, daysBetween(weekStart, last(e)));
      return { e, from, to, before: startOfDay(e.start) < weekStart, after: last(e) > weekEnd };
    })
    .sort((a, b) => isBanner(b.e) - isBanner(a.e) || a.from - b.from || b.to - b.from - (a.to - a.from) || a.e.start - b.e.start);
  for (const b of inWeek) {
    let lane = 0;
    while (lanes[lane]?.some((x) => x.from <= b.to && x.to >= b.from)) lane++;
    (lanes[lane] ??= []).push(b);
    bars.push({ ...b, lane });
  }
  return bars;
}

/** Plasserer overlappende hendelser side om side i dagvisningen. Tider i minutter fra midnatt. */
export function dayColumns(events, day) {
  const s0 = startOfDay(day).getTime();
  const next = addDays(day, 1).getTime();
  const mins = (t) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
  const items = events.map((e) => ({
    e,
    top: e.start.getTime() <= s0 ? 0 : mins(e.start),
    bottom: e.end.getTime() >= next ? 1440 : mins(e.end),
  }));
  for (const i of items) i.bottom = Math.max(i.bottom, i.top + 30);
  items.sort((a, b) => a.top - b.top || b.bottom - a.bottom);
  let group = [], groupEnd = -1;
  const close = () => { const n = Math.max(0, ...group.map((g) => g.col)) + 1; for (const g of group) g.cols = n; group = []; };
  for (const it of items) {
    if (it.top >= groupEnd) { close(); groupEnd = -1; }
    const used = new Set(group.filter((g) => g.bottom > it.top).map((g) => g.col));
    it.col = 0;
    while (used.has(it.col)) it.col++;
    group.push(it);
    groupEnd = Math.max(groupEnd, it.bottom);
  }
  close();
  return items;
}
