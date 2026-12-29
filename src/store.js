import { parseHaDate, isDateOnly, addDays, startOfDay } from "./date.js";

const norm = (v) => (v && typeof v === "object" ? v.dateTime || v.date : v);

export function parseEvent(raw, entity) {
  const s = norm(raw.start), e = norm(raw.end);
  const start = parseHaDate(s);
  let end = e ? parseHaDate(e) : start;
  const allDay = isDateOnly(s);
  if (allDay && end <= start) end = addDays(start, 1);
  return {
    entity, start, end, allDay,
    summary: (raw.summary || "").trim(),
    location: raw.location || "", description: (raw.description || "").trim(),
    uid: raw.uid, recurrence_id: raw.recurrence_id, rrule: raw.rrule,
    key: `${entity}|${raw.uid || raw.summary}|${s}`,
  };
}

/**
 * Holder kalendere, lister og værvarsel oppdatert gjennom Home Assistants egne
 * abonnementer. Kortet får beskjed med onChange når noe er nytt.
 */
export class Store {
  constructor(onChange) {
    this.onChange = onChange;
    this.cal = new Map();
    this.todo = new Map();
    this.forecast = null;
    this.colors = {};
    this.errors = new Set();
  }

  sync(hass, config, range) {
    this.hass = hass;
    if (this.conn && this.conn !== hass.connection) this.stop();
    this.conn = hass.connection;
    const cals = new Set(config.calendars.map((c) => c.entity));
    for (const [id, s] of this.cal) if (!cals.has(id)) this._drop(this.cal, id, s);
    for (const id of cals) this._calendar(id, range);
    const lists = new Set(config.todo_lists.map((c) => c.entity));
    for (const [id, s] of this.todo) if (!lists.has(id)) this._drop(this.todo, id, s);
    for (const id of lists) if (!this.todo.has(id)) this._todo(id);
    if (config.weather_entity !== this.weatherId) this._weather(config.weather_entity);
    this._registryColors([...cals]);
  }

  stop() {
    for (const m of [this.cal, this.todo]) for (const [id, s] of m) this._drop(m, id, s);
    this._weather(undefined);
    this.registryFor = undefined;
  }

  _drop(map, id, s) {
    s.unsub?.();
    clearInterval(s.poll);
    s.dead = true;
    map.delete(id);
    this.errors.delete(id);
  }

  _calendar(id, range) {
    const prev = this.cal.get(id);
    if (prev && prev.from <= range.from && prev.to >= range.to) return;
    const s = {
      from: prev ? new Date(Math.min(prev.from, range.from)) : range.from,
      to: prev ? new Date(Math.max(prev.to, range.to)) : range.to,
      events: prev?.events, loading: true,
    };
    this.cal.set(id, s);
    // Den gamle rekken blir stående til den nye er kommet, så listen ikke blinker.
    const retire = () => { if (prev && !prev.dead) { prev.dead = true; prev.unsub?.(); clearInterval(prev.poll); } };
    const got = (list) => {
      if (s.dead) return;
      retire();
      s.loading = false;
      if (list) { s.events = list.map((e) => parseEvent(e, id)); this.errors.delete(id); } else this.errors.add(id);
      this.onChange("events");
    };
    const rest = async () => {
      try {
        got(await this.hass.callApi("GET", `calendars/${id}?start=${encodeURIComponent(s.from.toISOString())}&end=${encodeURIComponent(s.to.toISOString())}`));
      } catch { got(null); }
    };
    this.conn
      .subscribeMessage((m) => got(m.events), { type: "calendar/event/subscribe", entity_id: id, start: s.from.toISOString(), end: s.to.toISOString() })
      .then((u) => (s.dead ? u() : (s.unsub = u)))
      .catch((err) => {
        // Eldre Home Assistant har ikke abonnement på hendelser. Da spør vi med jevne mellomrom.
        if (s.dead) return;
        if (err?.code === "unknown_command") { rest(); s.poll = setInterval(rest, 3e5); s.refetch = rest; } else got(null);
      });
  }

  /** Etter en endring: hent på nytt der det ikke finnes abonnement. */
  refresh(id) { this.cal.get(id)?.refetch?.(); }

  _todo(id) {
    const s = { items: undefined };
    this.todo.set(id, s);
    this.conn
      .subscribeMessage((m) => { s.items = m.items || []; this.errors.delete(id); this.onChange("todo", id); }, { type: "todo/item/subscribe", entity_id: id })
      .then((u) => (s.dead ? u() : (s.unsub = u)))
      .catch(() => { if (!s.dead) { this.errors.add(id); this.onChange("todo", id); } });
  }

  _weather(id) {
    this.weatherUnsub?.();
    this.weatherUnsub = undefined;
    this.weatherId = id;
    this.forecast = null;
    if (!id || !this.conn) return;
    this.conn
      .subscribeMessage((m) => {
        if (this.weatherId !== id) return;
        this.forecast = new Map((m.forecast || []).map((f) => [startOfDay(new Date(f.datetime)).getTime(), f]));
        this.onChange("weather");
      }, { type: "weather/subscribe_forecast", forecast_type: "daily", entity_id: id })
      .then((u) => (this.weatherId === id ? (this.weatherUnsub = u) : u()))
      .catch(() => {});
  }

  /** Kalenderfargene som er valgt i Home Assistant brukes når kortet ikke har en egen. */
  async _registryColors(ids) {
    const k = ids.join();
    if (!ids.length || this.registryFor === k) return;
    this.registryFor = k;
    try {
      const r = await this.hass.callWS({ type: "config/entity_registry/get_entries", entity_ids: ids });
      for (const id of ids) { const c = r[id]?.options?.calendar?.color; if (c) this.colors[id] = c; }
      this.onChange("events");
    } catch { /* fargene er bare en bonus */ }
  }
}
