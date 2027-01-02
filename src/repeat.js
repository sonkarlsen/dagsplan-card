// Home Assistant har ikke noe felt for gjentakelse på oppgaver. Kortet skriver derfor regelen på en
// egen linje i notatet, som «🔁 every 2 weeks». Den er lik på alle språk, og kan skrives for hånd.
import { addDays, dayKey, isDateOnly, parseHaDate, timeValue } from "./date.js";

const LINE = /^[ \t]*🔁\uFE0F?[ \t]*every(?:[ \t]+(\d{1,3}))?[ \t]+(day|week|month|year)s?(?:[ \t]*\((\d{1,2})\))?[ \t]*$/imu;

/** Valgene i skjemaet, og teksten for dem. */
export const TASK_RULES = { "1day": "daily", "1week": "weekly", "2week": "biweekly", "1month": "monthly", "1year": "yearly" };

/** Skiller regelen fra resten av notatet. */
export function readRepeat(note) {
  const m = note?.match(LINE);
  if (!m || m[1] === "0" || m[1] === "00" || m[1] === "000") return { text: note || "", rule: null };
  const text = note.replace(LINE, "").replace(/\n{2,}$|^\n+/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return { text, rule: { n: Number(m[1] || 1), unit: m[2].toLowerCase(), ...(m[3] ? { day: Number(m[3]) } : {}) } };
}
export const writeRepeat = (r) => (r ? `🔁 every ${r.n > 1 ? `${r.n} ${r.unit}s` : r.unit}${r.day ? ` (${r.day})` : ""}` : "");
export const repeatKey = (r) => (r ? `${r.n}${r.unit}` : "");
export const fromKeyed = (k) => { const m = k?.match(/^(\d+)(\w+)$/); return m ? { n: Number(m[1]), unit: m[2] } : null; };

/** Den 29., 30. og 31. huskes, så en kort måned ikke flytter oppgaven for godt. */
export function anchored(rule, due) {
  if (!rule) return null;
  const { day, ...r } = rule, d = due.getDate();
  return (r.unit === "month" || r.unit === "year") && d > 28 ? { ...r, day: d } : r;
}

function step(d, r, i) {
  const n = r.n * i;
  if (r.unit === "day") return addDays(d, n);
  if (r.unit === "week") return addDays(d, 7 * n);
  const first = new Date(d.getFullYear(), d.getMonth() + (r.unit === "year" ? 12 * n : n), 1), last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(r.day || d.getDate(), last));
}

/**
 * Neste frist, regnet fra fristen og aldri fra dagen oppgaven ble gjort. Annenhver torsdag blir
 * dermed annenhver torsdag, også når den krysses av for tidlig eller for sent. Runder som er
 * passert hoppes over. Svaret er på samme form som `due`.
 */
export function nextDue(due, rule, now = new Date()) {
  const at = parseHaDate(due), whole = isDateOnly(due), today = dayKey(now), time = timeValue(at);
  const late = (d) => (whole ? dayKey(d) <= today : new Date(d.getFullYear(), d.getMonth(), d.getDate(), at.getHours(), at.getMinutes()) <= now);
  let i = 1, d = step(at, rule, 1);
  while (late(d) && i < 20000) d = step(at, rule, ++i);
  return whole ? dayKey(d) : `${dayKey(d)} ${time}:00`;
}
/** Feltet fristen skal sendes i. */
export const dueField = (due) => (isDateOnly(due) ? { due_date: due } : { due_datetime: due.includes("T") ? `${dayKey(parseHaDate(due))} ${timeValue(parseHaDate(due))}:00` : due });
