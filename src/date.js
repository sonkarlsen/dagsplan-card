// Datohjelpere. Alt regnes i telefonens egen tidssone.
const p2 = (n) => String(n).padStart(2, "0");

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const dayKey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const fromKey = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 864e5);
export const startOfWeek = (d, first) => addDays(d, -((d.getDay() - first + 7) % 7));
export const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
export const monthsBetween = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
export const timeValue = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;

export function isoWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}

/** «2026-12-28» er en hel dag, alt annet er et klokkeslett. */
export const isDateOnly = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const parseHaDate = (s) => (isDateOnly(s) ? fromKey(s) : new Date(s));

/** Lokal tid med tidssoneavvik, slik Home Assistant vil ha den. */
export function toHaDateTime(d) {
  const off = -d.getTimezoneOffset();
  const sign = off < 0 ? "-" : "+";
  const a = Math.abs(off);
  return `${dayKey(d)}T${timeValue(d)}:00${sign}${p2(Math.floor(a / 60))}:${p2(a % 60)}`;
}

const cache = new Map();
const fmt = (lang, opts) => {
  const k = lang + JSON.stringify(opts);
  if (!cache.has(k)) cache.set(k, new Intl.DateTimeFormat(lang, opts));
  return cache.get(k);
};
const noDot = (s) => s.replace(/\.$/, "");
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Alt som avhenger av brukerens språk og klokkevalg i Home Assistant. */
export function formatters(locale) {
  const lang = locale?.language || navigator.language || "en";
  const tf = locale?.time_format;
  const timeOpts = { hour: "2-digit", minute: "2-digit" };
  if (tf === "24") timeOpts.hourCycle = "h23";
  if (tf === "12") Object.assign(timeOpts, { hour: "numeric", hour12: true });
  const timeLang = tf === "system" ? undefined : lang;
  // Med AM og PM: «9:00 AM», og bare «9 AM» i den smale margen på tidslinjen.
  const half = fmt(timeLang, timeOpts).resolvedOptions().hour12;
  if (half) timeOpts.hour = "numeric";
  const names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  let first = names.indexOf(locale?.first_weekday);
  if (first < 0) {
    try {
      const l = new Intl.Locale(lang);
      first = ((l.getWeekInfo?.() ?? l.weekInfo)?.firstDay ?? 1) % 7;
    } catch {
      first = 1;
    }
  }
  return {
    lang,
    firstWeekday: first,
    time: (d) => fmt(timeLang, timeOpts).format(d),
    hour: (d) => fmt(timeLang, half ? { hour: "numeric", hour12: true } : timeOpts).format(d),
    weekdayShort: (d) => noDot(fmt(lang, { weekday: "short" }).format(d)),
    monthShort: (d) => noDot(fmt(lang, { month: "short" }).format(d)),
    month: (d) => cap(fmt(lang, { month: "long" }).format(d)),
    monthYear: (d) => cap(fmt(lang, { month: "long", year: "numeric" }).format(d)),
    dayMonth: (d) => fmt(lang, { day: "numeric", month: "short" }).format(d),
    dayLong: (d) => fmt(lang, { weekday: "long", day: "numeric", month: "long" }).format(d),
    full: (d) => cap(fmt(lang, { weekday: "long", day: "numeric", month: "long" }).format(d)),
  };
}
