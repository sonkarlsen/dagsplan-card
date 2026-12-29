// Standardverdier. Editoren og kortet leser begge herfra.
export const VIEWS = ["agenda", "day", "week", "month", "lists"];

export const DEFAULTS = {
  title: "",
  views: VIEWS,
  start_view: "agenda",
  days_to_show: 14,
  show_empty_days: false,
  show_week_numbers: true,
  event_style: "block",
  density: "comfortable",
  show_end_time: true,
  show_location: true,
  show_calendar_name: false,
  show_countdown: true,
  show_progress: true,
  multiday: "every",
  merge_duplicates: true,
  past_events: "dim",
  day_start_hour: 7,
  follow_user: ["agenda"],
  lane_views: ["week"],
  weather_entity: "",
  lists_beside: true,
  todo_sort: "none",
  show_completed: true,
  show_suggestions: true,
  allow_edit: true,
  height: "full",
  bottom_space: 0,
  haptics: true,
};

export const PALETTE = ["blue", "orange", "green", "purple", "red", "teal", "pink", "amber", "indigo", "cyan", "brown", "light-green"];

const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((e) => (typeof e === "string" ? { entity: e } : { ...e })).filter((e) => e.entity);

const no = /^(nb|nn|no|da)/.test(globalThis.navigator?.language || "");

export function normalizeConfig(config) {
  if (!config || typeof config !== "object") throw new Error(no ? "Ugyldig oppsett" : "Invalid configuration");
  const calendars = asList(config.calendars);
  const todo_lists = asList(config.todo_lists);
  for (const c of calendars) if (!c.entity.startsWith("calendar.")) throw new Error(`${c.entity} ${no ? "er ikke en kalender" : "is not a calendar"}`);
  for (const l of todo_lists) if (!l.entity.startsWith("todo.")) throw new Error(`${l.entity} ${no ? "er ikke en gjøremålsliste" : "is not a to-do list"}`);
  const clean = Object.fromEntries(Object.entries(config).filter(([, v]) => v !== undefined && v !== null));
  const lanes = (Array.isArray(config.lanes) ? config.lanes : []).filter((l) => l && typeof l === "object")
    .map((l) => ({ ...l, calendars: asList(l.calendars).map((e) => e.entity), todo_lists: asList(l.todo_lists).map((e) => e.entity) }));
  const follow = clean.follow_user;
  if (follow !== undefined && !Array.isArray(follow)) clean.follow_user = follow ? VIEWS : [];
  const views = VIEWS.filter((v) => (clean.views?.length ? clean.views : VIEWS).includes(v));
  return { ...DEFAULTS, ...clean, views: views.length ? views : VIEWS, calendars, todo_lists, lanes };
}

/** Fargenavn fra Home Assistant blir temavariabler, så temaet bestemmer nyansen. */
export function cssColor(c) {
  if (!c) return "var(--primary-color)";
  if (/^(#|rgb|hsl|var\(|color|oklch|lab)/.test(c)) return c;
  if (c === "primary" || c === "accent") return `var(--${c}-color)`;
  return `var(--${c}-color, ${c})`;
}
