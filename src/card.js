import { LitElement, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import * as D from "./date.js";
import * as L from "./layout.js";
import * as I from "./icons.js";
import { svg } from "./icons.js";
import { translator } from "./text.js";
import { normalizeConfig, cssColor, PALETTE } from "./config.js";
import { Store } from "./store.js";
import { tagger } from "./assign.js";
import { nextDue, dueField, repeatKey, TASK_RULES } from "./repeat.js";
import { clearSubs, tickSub } from "./subs.js";
import { fit, ruler } from "./fit.js";
import { styles } from "./styles.js";
import { sheetMixin } from "./sheets.js";

const WEEKS_BACK = 52, WEEKS = 157, MONTHS_BACK = 24, MONTHS = 61;
// Agenda står som tekst. De andre er samme kalenderikon med én dag, én uke og hele måneden.
const TAB_ICONS = { day: I.mdiCalendarTodayOutline, week: I.mdiCalendarWeekOutline, month: I.mdiCalendarMonthOutline, lists: I.mdiFormatListChecks };
const HIDDEN_KEY = "dagsplan-card:hidden", DAYS_KEY = "dagsplan-card:days";
const WX = {
  "clear-night": "weather-night", cloudy: "weather-cloudy", exceptional: "alert-circle-outline", fog: "weather-fog", hail: "weather-hail",
  lightning: "weather-lightning", "lightning-rainy": "weather-lightning-rainy", partlycloudy: "weather-partly-cloudy", pouring: "weather-pouring",
  rainy: "weather-rainy", snowy: "weather-snowy", "snowy-rainy": "weather-snowy-rainy", sunny: "weather-sunny", windy: "weather-windy", "windy-variant": "weather-windy-variant",
};

export class DagsplanCard extends sheetMixin(LitElement) {
  static styles = styles;
  static properties = {
    preview: { type: Boolean }, layout: { attribute: false },
    _config: { state: true }, _tab: { state: true }, _land: { state: true }, _sel: { state: true }, _listTo: { state: true }, _listFrom: { state: true },
    _now: { state: true }, _sheet: { state: true }, _hidden: { state: true }, _tick: { state: true }, _monthH: { state: true }, _dayAnim: { state: true },
    _open: { state: true }, _typed: { state: true }, _who: { state: true }, _pickedDays: { state: true }, _full: { state: true }, _font: { state: true },
  };

  static getConfigElement() { return document.createElement("dagsplan-card-editor"); }
  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states || {});
    const weather = ids.find((i) => i.startsWith("weather."));
    return {
      calendars: ids.filter((i) => i.startsWith("calendar.")).slice(0, 6).map((entity) => ({ entity })),
      todo_lists: ids.filter((i) => i.startsWith("todo.")).slice(0, 3).map((entity) => ({ entity })),
      ...(weather ? { weather_entity: weather } : {}),
    };
  }

  constructor() {
    super();
    this._now = new Date();
    this._today = D.startOfDay(this._now);
    this._sel = this._today;
    this._who = {};
    this._typed = {};
    this._open = {};
    this._pending = new Map();
    this._renewed = new Set();
    this._saving = [];
    this._line = new Map();
    this._unfold = new Set();
    this._lost = [];
    this._hidden = new Set();
    try { this._hidden = new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]")); } catch { /* privat modus */ }
    this._pickedDays = 1;
    try { this._pickedDays = Math.min(7, Math.max(1, Number(localStorage.getItem(DAYS_KEY)) || 1)); } catch { /* privat modus */ }
    this._range = { from: D.addMonths(this._today, -1), to: D.addMonths(this._today, 3) };
    this._store = new Store((what, id) => {
      if (what === "todo") this._settle(id);
      if (what !== "weather") this._model = this._lanes = undefined;
      this._tick = (this._tick || 0) + 1;
    });
  }

  /* ---------- Plass ---------- */
  /** Listene står ved siden av kalenderen når skjermen er bred og ligger. Da trengs ikke fanen Lister. */
  get _beside() {
    const c = this._config;
    return !!(this._land && this._full >= 800 && c.lists_beside && c.todo_lists.length && c.views.includes("lists") && c.views.length > 1);
  }
  get _side() { return this._beside ? Math.round(Math.min(400, Math.max(300, this._full * 0.32))) : 0; }
  /** Bredden kalenderen har for seg selv. */
  get _w() { return this._full ? this._full - this._side : 0; }
  get _view() { return this._beside && this._tab === "lists" ? this._calTab || this._config.views.find((v) => v !== "lists") : this._tab; }
  set _view(v) { this._tab = v; if (v !== "lists") this._calTab = v; }
  /** Så mange dager det er plass til i Dag: tre på telefon, opptil sju på nettbrett. */
  get _maxDays() { return Math.max(3, Math.min(7, Math.floor((this._w - 64) / 90))); }
  get _days() { return Math.min(this._pickedDays, this._maxDays); }

  /* ---------- Home Assistant ---------- */
  setConfig(config) {
    const c = normalizeConfig(config);
    const first = !this._config;
    const viewChanged = this._config?.start_view !== c.start_view;
    this._config = c;
    this._model = this._lanes = undefined;
    if (first || viewChanged || !c.views.includes(this._view)) this._view = c.views.includes(c.start_view) ? c.start_view : c.views[0];
    if (first) this._resetList();
    this._sync();
  }
  set hass(h) {
    const old = this._hass;
    this._hass = h;
    if (!old || old.locale !== h.locale || old.language !== h.language) {
      this._f = D.formatters(h.locale || { language: h.language });
      this._t = translator(this._f.lang);
      this._weekBase = D.addDays(D.startOfWeek(this._today, this._f.firstWeekday), -7 * WEEKS_BACK);
    }
    if (!old || old.connection !== h.connection) this._sync();
    this._store.hass = h;
    const ids = this._config ? [...this._config.calendars, ...this._config.todo_lists, ...this._config.lanes.map((l) => ({ entity: l.person }))] : [];
    if (old && ids.some((c) => old.states[c.entity] !== h.states[c.entity])) this._model = this._lanes = undefined;
    if (!old || old.user?.id !== h.user?.id || old.locale !== h.locale || old.themes !== h.themes || ids.some((c) => old.states[c.entity] !== h.states[c.entity])) this.requestUpdate();
  }
  get hass() { return this._hass; }

  getCardSize() { return 12; }
  getGridOptions() { return { columns: "full", min_columns: 6 }; }

  connectedCallback() {
    super.connectedCallback();
    this._sync();
    this._clock = setInterval(() => this._minute(), 20000);
    this._measureLater = () => { this._measure(); clearTimeout(this._mt); this._mt = setTimeout(() => this._measure(), 350); };
    // En navbar setter gjerne av plassen sin litt etter at kortet er på plass.
    this._aroundRo = new ResizeObserver(() => this._measure());
    for (const el of this._around()) this._aroundRo.observe(el, { box: "border-box" });
    // Skriften kan komme etter kortet. Da måles teksten på nytt.
    document.fonts?.addEventListener("loadingdone", (this._fontsIn = () => (this._font = undefined)));
    window.addEventListener("resize", this._measureLater);
    this.addEventListener("focusout", this._measureLater);
    document.addEventListener("visibilitychange", (this._vis = () => document.visibilityState === "visible" && this._minute()));
    requestAnimationFrame(this._measureLater);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._store.stop();
    clearInterval(this._clock);
    window.removeEventListener("resize", this._measureLater);
    this.removeEventListener("focusout", this._measureLater);
    document.removeEventListener("visibilitychange", this._vis);
    this._monthRo?.disconnect();
    this._aroundRo?.disconnect();
    this._widthRo?.disconnect();
    this._widthEl = undefined;
    document.fonts?.removeEventListener("loadingdone", this._fontsIn);
    this._monthEl = undefined;
  }

  _minute() {
    const now = new Date();
    if (now.getMinutes() === this._now.getMinutes() && now - this._now < 6e4) return;
    this._now = now;
    if (D.dayKey(now) !== D.dayKey(this._today)) {
      const wasToday = D.dayKey(this._sel) === D.dayKey(this._today);
      this._today = D.startOfDay(now);
      this._weekBase = D.addDays(D.startOfWeek(this._today, this._f.firstWeekday), -7 * WEEKS_BACK);
      this._resetList();
      if (wasToday) this._sel = this._today;
    }
  }
  _sync() {
    if (this._hass && this._config && this.isConnected) this._store.sync(this._hass, this._config, this._range);
  }
  /** Sørger for at det er hentet hendelser for perioden, med litt slingringsmonn. */
  _ensure(from, to) {
    const r = this._range;
    if (from >= r.from && to <= r.to) return;
    this._range = { from: from < r.from ? D.addMonths(from, -1) : r.from, to: to > r.to ? D.addMonths(to, 3) : r.to };
    this._sync();
  }
  /** Elementene rundt kortet, ut til siden. */
  _around() {
    const out = [];
    for (let n = this; (n = n.assignedSlot || n.parentNode || n.host) && n !== document.body && n !== document;) if (n.nodeType === 1) out.push(n);
    return out;
  }
  /** Tom plass under kortet, slik en navbar setter av. Er det andre kort der, skal de få stå. */
  _beneath() {
    const page = document.scrollingElement, end = this.getBoundingClientRect().bottom, path = new Set([this, ...this._around()]);
    const low = (k) => { const r = k.getBoundingClientRect(); return r.height > 1 && r.bottom > end + 1 && !/fixed|absolute/.test(getComputedStyle(k).position); };
    for (const el of path) if (el !== this && [...(el.shadowRoot?.children || []), ...el.children].some((k) => !path.has(k) && low(k))) return 0;
    const free = page.scrollHeight > page.clientHeight ? Math.round(page.scrollHeight - page.scrollTop - end) : 0;
    return free > 0 && free <= 260 ? free : 0;
  }
  /**
   * Fyller skjermen fra der kortet begynner og ned til bunnen. En navbar legger seg over siden og
   * setter av plass under kortet. Kortet går inn under den, og lar innholdet slutte over den.
   */
  _measure() {
    if (!this._config || !this.isConnected) return;
    const st = this.style, space = this._config.bottom_space || 0, was = st.marginBottom;
    // Et tastatur gjør skjermen lavere. Oppsettet skal ikke bytte mens noen skriver.
    let on = document.activeElement;
    while (on?.shadowRoot?.activeElement) on = on.shadowRoot.activeElement;
    if (this._land === undefined || !/^(input|textarea|select)$/.test(on?.localName || "")) this._land = window.innerWidth > window.innerHeight && window.innerHeight >= 500;
    let h = "auto", pad = `${space}px`, under = 0;
    if (this.preview) { h = "600px"; pad = "0px"; }
    else if (this._config.height === "full") {
      const top = Math.max(0, this.getBoundingClientRect().top + (document.scrollingElement?.scrollTop || 0));
      h = `${Math.max(420, Math.round(window.innerHeight - top))}px`;
      st.setProperty("--h", h);
      if (was) st.marginBottom = "";
      under = this._beneath();
      pad = under > 24 ? `${Math.max(space, under)}px` : `calc(${pad} + var(--safe-b))`;
    }
    st.setProperty("--h", h); st.setProperty("--pad", pad);
    st.marginBottom = under ? `-${under}px` : "";
  }

  /* ---------- Data ---------- */
  _sources(kind) {
    const base = kind === "cal" ? 0 : this._config.calendars.length;
    const list = kind === "cal" ? this._config.calendars : this._config.todo_lists;
    return list.map((c, i) => {
      const st = this._hass.states[c.entity];
      return {
        ...c, name: c.name || st?.attributes.friendly_name || c.entity, features: st?.attributes.supported_features || 0,
        icon: c.icon || st?.attributes.icon, css: cssColor(c.color || this._store.colors[c.entity] || PALETTE[(base + i) % PALETTE.length]),
      };
    });
  }
  /* Lanes: grupper av kalendere og lister. En kalender kan ligge i flere, og det som ikke ligger i noen er felles. */
  get lanes() {
    if (this._lanes) return this._lanes;
    const cfg = this._config, cals = this._sources("cal"), lists = this._sources("todo");
    const all = cfg.lanes.map((l, i) => {
      const p = this._hass.states[l.person], first = cals.find((c) => l.calendars.includes(c.entity)) || lists.find((x) => l.todo_lists.includes(x.entity));
      const pic = p?.attributes.entity_picture;
      return {
        id: String(i), name: l.name || p?.attributes.friendly_name || `Lane ${i + 1}`, own: !!l.name, personName: p?.attributes.friendly_name, user: p?.attributes.user_id, icon: l.icon, always: !!l.always,
        picture: pic && !l.icon ? (this._hass.hassUrl ? this._hass.hassUrl(pic) : pic) : "", css: l.color ? cssColor(l.color) : first?.css || "var(--primary-color)", ids: new Set([...l.calendars, ...l.todo_lists]),
      };
    });
    const rest = [...cals, ...lists].filter((c) => !all.some((l) => l.ids.has(c.entity))).map((c) => c.entity);
    const shared = all.length && rest.length ? [{ id: "felles", auto: true, always: true, name: this._t("shared"), icon: "", css: "var(--secondary-text-color)", ids: new Set(rest) }] : [];
    return (this._lanes = [...all, ...shared]);
  }
  _follows(view = this._view) { return this._config.follow_user.includes(view); }
  /** Hvem visningen er for akkurat nå: id-en til en lane, eller tom for alle. */
  _lane(view = this._view) {
    if (!this.lanes.length) return "";
    const picked = this._who[this._follows(view) ? "me" : "all"];
    if (picked !== undefined) return this.lanes.some((l) => l.id === picked) ? picked : "";
    const mine = this._follows(view) && this._hass.user && this.lanes.find((l) => l.user && l.user === this._hass.user.id);
    return mine ? mine.id : "";
  }
  _pickLane(id) {
    this._haptic("selection");
    this._who = { ...this._who, [this._follows() ? "me" : "all"]: id };
    if (this._view === "agenda") this._lock = true, this.updateComplete.then(() => this._go(this._sel, false));
  }
  /** Skal en kalender eller liste være med når bare denne lanen vises? Det som er felles er alltid med. */
  _inLane(entity, id) { return !id || this.lanes.some((l) => (l.id === id || l.always) && l.ids.has(entity)); }

  /* Oppgaver: hvem hver av dem gjelder. En oppgave uten navn følger listen den ligger i. */
  get _tags() {
    const lanes = this.lanes;
    if (this._tagger?.lanes !== lanes) this._tagger = { lanes, ...tagger(lanes), cache: new Map() };
    return this._tagger;
  }
  _items(entity) {
    const raw = this._store.todo.get(entity)?.items, { cache, parse } = this._tags;
    if (!raw) return undefined;
    if (cache.get(entity)?.raw !== raw) cache.set(entity, { raw, out: raw.map(parse) });
    let out = cache.get(entity).out;
    // Det som er på vei til Home Assistant står i listen allerede.
    for (const s of this._saving) if (s.entity === entity) out = s.was ? out.map((i) => (i.uid === s.raw.uid ? parse(s.raw) : i)) : [...out, { ...parse(s.raw), wait: true }];
    // En gjentakende oppgave får ny frist med en gang. Den står som avkrysset på den gamle plassen et øyeblikk.
    return this._pending.size ? out.map((i) => { const p = this._pending.get(i.uid); return p?.uid ? p : i; }) : out;
  }
  _isFor(entity, item, id) { return !id || (item.who.length ? item.who.includes(id) : this._inLane(entity, id)); }
  _itemsFor(entity, id) { return (this._items(entity) || []).filter((i) => this._isFor(entity, i, id)); }

  get model() { return this._modelFor(this._lane()); }
  _modelFor(id, only) {
    this._model ??= new Map();
    const key = only ? `=${id}` : id;
    if (this._model.has(key)) return this._model.get(key);
    const lane = only && this.lanes.find((l) => l.id === id);
    const m = this._build((entity) => !this._hidden.has(entity) && (lane ? lane.ids.has(entity) : this._inLane(entity, id)),
      (entity, item) => !this._hidden.has(entity) && (lane ? (item.who.length ? item.who.includes(id) : lane.ids.has(entity)) : this._isFor(entity, item, id)));
    this._model.set(key, m);
    return m;
  }
  _build(shown, wanted) {
    const cfg = this._config;
    const cals = this._sources("cal"), lists = this._sources("todo");
    const events = L.collect(cals.filter((c) => shown(c.entity)).map((cal) => ({ cal, events: this._store.cal.get(cal.entity)?.events || [] })), { merge: cfg.merge_duplicates });
    const tasks = [], overdue = [];
    for (const list of lists) {
      if (list.show_in_calendar === false) continue;
      for (const item of this._items(list.entity) || []) {
        if (!item.due || !wanted(list.entity, item) || (item.status !== "needs_action" && !this._pending.has(item.uid))) continue;
        const allDay = D.isDateOnly(item.due);
        const start = D.parseHaDate(item.due);
        const t = { todo: item, list, cals: [list], start, end: allDay ? D.addDays(start, 1) : new Date(+start + 18e5), allDay, summary: item.summary, key: `todo|${item.uid}` };
        tasks.push(t);
        if (D.startOfDay(start) < this._today) overdue.push(t);
      }
    }
    const all = [...events, ...tasks];
    const days = L.byDay(all);
    for (const l of days.values()) l.sort((a, b) => this._rank(a) - this._rank(b) || a.start - b.start);
    return { cals, lists, events, tasks, overdue, all, days, loaded: !cals.length || cals.some((c) => this._store.cal.get(c.entity)?.events) };
  }
  _rank(e) { return L.isBanner(e) ? (e.todo ? 1 : 0) : 2; }
  _dayItems(d) { return this.model.days.get(D.dayKey(d)) || []; }
  _isPast(e) { return !e.todo && e.end <= this._now; }
  _paint(e) {
    const c = e.cals.map((x) => x.css);
    return { "--c": c[0], ...(c.length > 1 ? { "--bar": `linear-gradient(${c.map((x, i) => `${x} ${(i / c.length) * 100}% ${((i + 1) / c.length) * 100}%`).join()})` } : {}) };
  }

  /* ---------- Bevegelse mellom dager og visninger ---------- */
  _resetList() {
    this._listFrom = this._today;
    this._listTo = D.addDays(this._today, this._config.days_to_show - 1);
    this._listMax = 120;
    this._anchor = undefined;
  }
  _setView(v) {
    if (v === this._view) return v === "agenda" ? this._go(this._today) : undefined;
    this._view = v;
    this._haptic("selection");
    if (v === "agenda") this._go(this._sel, false);
  }
  _go(day, smooth = true) {
    day = D.startOfDay(day);
    const prev = this._sel;
    this._sel = day;
    this._ensure(D.addDays(day, -7), D.addDays(day, 21));
    if (this._view === "day") { const n = D.daysBetween(prev, day); if (n) this._dayAnim = { dir: n > 0 ? "h" : "v", id: (this._dayAnim?.id || 0) + 1 }; this._dayScrolled = undefined; }
    if (this._view !== "agenda") return;
    if (day < this._listFrom || D.daysBetween(this._today, day) > 200) this._listFrom = day < this._today ? day : D.addDays(day, -7);
    else if (+day === +this._today) this._listFrom = this._today;
    const need = D.addDays(day, this._config.days_to_show);
    if (need > this._listTo) this._listTo = need;
    this._anchor = D.dayKey(day);
    this._lock = true;
    this.updateComplete.then(() => {
      const sc = this.renderRoot.querySelector(".agenda");
      const el = sc?.querySelector(`[data-day="${this._anchor}"]`);
      if (!el) return (this._lock = false);
      const to = el.previousElementSibling?.classList.contains("day") || el.previousElementSibling?.classList.contains("weeksep") ? el.offsetTop : 0;
      const near = Math.abs(sc.scrollTop - to) < 1600 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      sc.scrollTo({ top: to, behavior: smooth && near ? "smooth" : "instant" });
      clearTimeout(this._lt);
      this._lt = setTimeout(() => (this._lock = false), smooth && near ? 700 : 120);
    });
  }
  _onAgendaScroll(ev) {
    const sc = ev.currentTarget;
    if (sc.scrollTop + sc.clientHeight > sc.scrollHeight - 700) this._extend();
    if (this._lock) return;
    let hit;
    for (const el of sc.querySelectorAll(".day")) { if (el.offsetTop <= sc.scrollTop + 24) hit = el; else break; }
    hit ??= sc.querySelector(".day");
    if (hit && hit.dataset.day !== D.dayKey(this._sel)) this._sel = D.fromKey(hit.dataset.day);
  }
  _extend() {
    if (D.daysBetween(this._today, this._listTo) >= this._listMax) return false;
    this._listTo = D.addDays(this._listTo, this._config.days_to_show);
    this._ensure(this._listFrom, this._listTo);
    return true;
  }
  _haptic(type = "light") {
    if (this._config.haptics) window.dispatchEvent(Object.assign(new Event("haptic", { bubbles: false, composed: true }), { detail: type }));
  }

  /* ---------- Oppgaver ---------- */
  _todoCall(service, entity, data) {
    const send = () => this._hass.callService("todo", service, data, { entity_id: entity });
    if (service !== "update_item") return send();
    // Endringer av samme oppgave sendes én om gangen, så den siste alltid blir stående.
    const key = `${entity}|${data.item}`, run = (this._line.get(key) || Promise.resolve()).then(send), end = run.catch(() => {}).then(() => { if (this._line.get(key) === end) this._line.delete(key); });
    this._line.set(key, end);
    return run;
  }
  /** Krysser av en deloppgave. Hovedoppgaven krysses av for seg. */
  async _check(list, item, n) {
    if (item.wait || !(list.features & 4)) return;
    const done = !item.subs[n].done, description = tickSub(item.raw.description, n, done);
    this._haptic(done ? "success" : "light");
    try { await this._save(list, { uid: item.uid, description }, () => this._todoCall("update_item", list.entity, { item: item.uid, description })); } catch (e) { this._fail(e); }
  }
  /** Til neste runde starter deloppgavene uten avkryssing. */
  _fresh(item) { return item.subs.some((s) => s.done) ? { description: clearSubs(item.raw.description) } : {}; }
  /** Viser oppgaven med en gang, og lagrer den etterpå. Går lagringen galt, tas den bort igjen. Med uid er det en endring. */
  async _save(list, item, send) {
    const have = this._store.todo.get(list.entity)?.items || [], old = item.uid && have.find((i) => i.uid === item.uid);
    const s = { entity: list.entity, set: item, raw: { uid: `ny-${(this._nr = (this._nr || 0) + 1)}`, status: "needs_action", ...old, ...this._saving.findLast((x) => x.was && x.entity === list.entity && x.raw.uid === item.uid)?.raw, ...item }, was: old && JSON.stringify(old), known: new Set(have.map((i) => i.uid)) };
    s.drop = () => drop();
    const drop = () => { if (!this._saving.includes(s)) return false; this._saving = this._saving.filter((x) => x !== s); this._redraw(); return true; };
    this._saving = [...this._saving, s];
    this._redraw();
    // Er den alt kommet i listen, ble den lagret, selv om svaret ble borte på veien.
    try { await send(); } catch (e) { if (drop()) throw e; return; }
    s.saved = true;
    this._settle(list.entity);
    setTimeout(drop, 6e4);
  }
  _redraw() { this._model = undefined; this.requestUpdate(); }
  /** Bytter det vi viste på forhånd med det Home Assistant har lagret. */
  _settle(entity) {
    const have = this._store.todo.get(entity)?.items;
    if (!have || !this._saving.length) return;
    const norm = (x) => (x || "").trim().toLowerCase(), taken = new Set(), before = this._saving.length;
    const claim = (s, test) => { const hit = have.find((i) => !s.known.has(i.uid) && !taken.has(i.uid) && test(i)); if (hit) taken.add(hit.uid); return !hit; };
    const keep = (f) => (this._saving = this._saving.filter((s) => s.entity !== entity || f(s)));
    keep((s) => { if (!s.was) return claim(s, (i) => norm(i.summary) === norm(s.raw.summary)); const now = have.find((i) => i.uid === s.raw.uid);
      if (!s.saved || (now && JSON.stringify(now) === s.was)) return true;
      if (!now || Object.keys(s.set).every((k) => norm(now[k]) === norm(s.set[k]))) return false;
      // Listen er endret, men ikke til det vi sendte. Det kan være et mellomsteg, så den får litt tid.
      s.late ??= setTimeout(s.drop, 4000);
      return true;
    });
    // Noen lister skriver om tittelen. Da er det den nye som ingen andre har gjort krav på.
    keep((s) => s.was || !s.saved || claim(s, () => true));
    for (const s of this._saving) if (s.entity === entity) for (const id of taken) s.known.add(id);
    if (this._saving.length !== before) this._redraw();
  }
  async _toggle(list, item, quiet) {
    if (item.wait) return;
    const done = item.status !== "completed", next = done && this._next(list, item);
    if (next && this._pending.has(item.uid)) return;
    this._haptic(done ? "success" : "light");
    if (done) {
      this._pending.set(item.uid, next ? item : true);
      this._redraw();
    }
    // Står som avkrysset til svaret er kommet, og minst så lenge at du ser det.
    const seen = new Promise((r) => setTimeout(r, 900)), free = () => seen.then(() => { if (this._pending.delete(item.uid)) this._redraw(); });
    try {
      if (next) {
        await this._todoCall("update_item", list.entity, { item: item.uid, status: "needs_action", ...dueField(next), ...this._fresh(item) });
        this._saving = this._saving.filter((s) => s.raw.uid !== item.uid);
        free();
        this._toast(this._t("again_toast", { t: item.summary, d: this._f.dayLong(D.parseHaDate(next.replace(" ", "T"))) }), { text: this._t("undo"), action: () => this._todoCall("update_item", list.entity, { item: item.uid, status: "needs_action", ...dueField(item.due), ...(this._fresh(item).description === undefined ? {} : { description: item.raw.description }) }) });
        return;
      }
      await this._todoCall("update_item", list.entity, { item: item.uid, status: done ? "completed" : "needs_action" });
      if (done) free();
      if (done && !quiet) this._toast(this._t("done_toast", { t: item.summary }), { text: this._t("undo"), action: () => this._todoCall("update_item", list.entity, { item: item.uid, status: "needs_action" }) });
    } catch (e) {
      this._pending.delete(item.uid);
      this._redraw();
      this._fail(e);
    }
  }
  /** Neste frist for en oppgave som gjentas, ellers null. */
  _next(list, item) { return item.repeat && item.due && list.features & 4 && list.features & 48 ? nextDue(item.due, item.repeat) : null; }
  /**
   * Oppgaver som er krysset av et annet sted, i den vanlige listen eller med stemmen, får også ny frist.
   * Alle enheter regner ut det samme og endrer den samme oppgaven, så det gjør ingenting om flere gjør det.
   */
  _renew() {
    if (!this._config?.allow_edit || this.preview) return;
    for (const list of this._sources("todo")) for (const i of this._items(list.entity) || []) {
      const key = `${i.uid}|${i.due}`;
      if (i.status !== "completed" || this._renewed.has(key) || !this._next(list, i)) continue;
      this._renewed.add(key);
      // Litt tid til å angre en feil avkryssing der den ble gjort.
      setTimeout(async () => {
        this._renewed.delete(key);
        const now = this.isConnected && (this._items(list.entity) || []).find((x) => x.uid === i.uid), next = now && now.status === "completed" && now.due === i.due && this._next(list, now);
        if (!next) return;
        try { await this._todoCall("update_item", list.entity, { item: i.uid, status: "needs_action", ...dueField(next), ...this._fresh(now) }); } catch { this._renewed.add(key); }
      }, 5000);
    }
  }
  async _addTo(list, typed, again) {
    const { text, who } = this._tags.read(typed.trim()), lane = this._listLane(), note = !!(list.features & 64);
    if (!text) return;
    // Står du hos én person, og listen ikke er dennes, gjelder det du legger til den personen.
    if (!who.length && lane && !this._inLane(list.entity, lane)) who.push(lane);
    if (!again) this._typed = { ...this._typed, [list.entity]: "" };
    const old = (this._items(list.entity) || []).find((i) => i.status === "completed" && !i.repeat && i.summary.toLowerCase() === text.toLowerCase());
    this._haptic("light");
    try {
      if (old && list.features & 4) {
        const w = this._tags.write(old.summary, old.description, who, note, null, old.subs.map((s) => ({ ...s, done: false }))), fresh = this._fresh(old);
        const on = who.length > 0;
        await this._save(list, { uid: old.uid, status: "needs_action", ...(on ? (note ? { description: w.note } : { summary: w.title }) : fresh) },
          () => this._todoCall("update_item", list.entity, { item: old.uid, status: "needs_action", ...(on ? (note ? { description: w.note } : { rename: w.title }) : fresh) }));
      } else {
        const w = this._tags.write(text, "", who, note);
        const more = w.note ? { description: w.note } : {};
        await this._save(list, { summary: w.title, ...more }, () => this._todoCall("add_item", list.entity, { item: w.title, ...more }));
      }
    } catch (e) {
      // Har du begynt på den neste, får den stå i fred.
      const busy = this._typed[list.entity];
      if (!busy) this._typed = { ...this._typed, [list.entity]: typed };
      this._haptic("failure");
      this._toast(this._t("not_saved", { t: text, e: e?.message || e }), busy ? { text: this._t("retry"), action: () => this._addTo(list, typed, true) } : undefined);
    }
  }
  _toast(message, action) {
    this.dispatchEvent(new CustomEvent("hass-notification", { bubbles: true, composed: true, detail: { message, duration: 4000, ...(action ? { action } : {}) } }));
  }
  _fail(e) { this._haptic("failure"); this._toast(this._t("failed", { e: e?.message || e })); }

  /* ---------- Tegning ---------- */
  /** Skriften og bredden teksten skal passe i. */
  _type() {
    const card = this.renderRoot.querySelector("ha-card"), probe = this.renderRoot.querySelector(".probe");
    if (!card || !probe) return;
    if (card !== this._widthEl) {
      this._widthRo?.disconnect();
      this._widthEl = card;
      (this._widthRo = new ResizeObserver(() => { if (card.clientWidth) this._full = card.clientWidth; })).observe(card);
    }
    const family = getComputedStyle(card).fontFamily, size = parseFloat(getComputedStyle(probe).fontSize) || 14;
    if (this._font?.family !== family || this._font.m !== size) this._font = { family, m: size, width: ruler(family) };
  }
  /** Teksten delt i linjer som får plass. Hele teksten ligger alltid på knappen for skjermlesere. */
  _lines(text, room, max, size, weight = 400) {
    if (!this._font || !this._w || room < 14) return text;
    return fit(text, room - 1, max, this._font.width(`${weight} ${size}px`)).lines.map((l) => html`<span class="ln">${l} </span>`);
  }
  _wide(text, size, weight = 400) { return this._font ? this._font.width(`${weight} ${size}px`)(text) : 0; }

  updated(ch) {
    this._type();
    if (this._hass) this._renew();
    if (ch.has("_config") || ch.has("preview")) this._measure();
    if (this._view === "agenda" && this._config && this._hass) {
      const sc = this.renderRoot.querySelector(".agenda");
      if (sc && sc.clientHeight && sc.scrollHeight < sc.clientHeight + 300 && this.model.loaded) this._extend();
    }
    const m = this.renderRoot.querySelector(".month dagsplan-pager");
    if (m !== this._monthEl) {
      this._monthRo?.disconnect();
      this._monthEl = m || undefined;
      if (m) { this._monthRo = new ResizeObserver(() => { const pg = m.querySelector(".page"), h = pg ? pg.clientHeight - parseFloat(getComputedStyle(pg).paddingBottom) : 0; if (h && h !== this._monthH) this._monthH = h; }); this._monthRo.observe(m); }
    }
    const day = this.renderRoot.querySelector(".timeline");
    if (day && this._dayScrolled !== D.dayKey(this._sel) && this.model.loaded) {
      this._dayScrolled = D.dayKey(this._sel);
      const timed = this._dayItems(this._sel).filter((e) => !L.isBanner(e) && e.start >= this._sel);
      const isToday = +this._sel === +this._today;
      const hour = isToday ? this._now.getHours() - 1.5 : Math.min(this._config.day_start_hour, timed[0] ? timed[0].start.getHours() - 0.3 : 24);
      day.scrollTop = Math.max(0, hour * 54 - 9); // litt over, så klokkeslettet øverst ikke kuttes
    }
  }

  render() {
    if (!this._config || !this._hass) return nothing;
    const cfg = this._config, t = this._t;
    const cls = `${cfg.event_style === "line" ? "linje" : ""} ${cfg.density === "compact" ? "tett" : ""} ${cfg.height === "auto" ? "auto" : ""}`;
    if (!cfg.calendars.length && !cfg.todo_lists.length)
      return html`<ha-card><div class="empty">${svg(I.mdiCalendarBlankOutline)}<b>${t("no_setup")}</b><span class="mute">${t("no_setup_hint")}</span></div></ha-card>`;
    const m = this.model;
    const bad = [...m.cals, ...m.lists].filter((c) => this._store.errors.has(c.entity) || !this._hass.states[c.entity]);
    return html`<div class=${cls} style=${styleMap({ "--wn": cfg.show_week_numbers ? "26px" : "0px" })}>
      <ha-card><div class="cal ${this._w >= 700 ? "wide" : ""}">
        ${cfg.title ? html`<div class="title">${cfg.title}</div>` : ""}
        <div class="top">${this._bar()}${this._tabs()}</div>
        ${bad.length ? html`<div class="warn">${svg(I.mdiAlertCircleOutline)}<span>${t("load_failed", { n: bad.map((b) => b.name).join(", ") })}</span></div>` : ""}
        ${this._under()}
        ${this._view === "agenda" || (this._view === "day" && this._days < 7) ? this._strip() : ""}
        <div class="main">${this[`_${this._view}View`]()}</div><i class="probe" aria-hidden="true"></i></div>
        ${this._beside ? html`<aside class="beside" style="width:${this._side}px" aria-label=${t("view_lists")}>${this._listsView()}</aside>` : ""}
      </ha-card>
      ${this._renderSheet()}
    </div>`;
  }

  _tabs() {
    const v = this._config.views.filter((x) => x !== "lists" || !this._beside);
    if (v.length < 2) return "";
    const open = this._openCount();
    return html`<div class="tabs" role="tablist">${v.map((x) => html`
      ${x === "lists" && v.length > 1 ? html`<span class="sep"></span>` : ""}
      <button role="tab" aria-selected=${x === this._view} title=${TAB_ICONS[x] ? this._t(`view_${x}`) : nothing} @click=${() => this._setView(x)}>${TAB_ICONS[x] ? html`${svg(TAB_ICONS[x])}<span class="vh">${this._t(`view_${x}`)}</span>` : this._t(`view_${x}`)}${x === "lists" && open ? html`<span class="n">${open}</span>` : ""}</button>`)}</div>`;
  }
  _openCount() { return this._shownLists().reduce((n, l) => n + this._itemsFor(l.entity, this._listLane()).filter((i) => i.status === "needs_action").length, 0); }
  /** Ved siden av kalenderen gjelder listene den samme personen som kalenderen. */
  _listLane() { return this._lane(this._beside ? this._view : "lists"); }
  _shownLists() { const id = this._listLane(); return this.model.lists.filter((l) => !this._hidden.has(l.entity) && (this._inLane(l.entity, id) || this._itemsFor(l.entity, id).some((i) => i.status === "needs_action"))); }
  _face(l, cls = "") {
    if (!l) return html`<span class="face all ${cls}">${svg(I.mdiAccountGroupOutline)}</span>`;
    return html`<span class="face ${cls} ${l.auto ? "all" : ""}" style="--c:${l.css}">${l.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : l.picture ? html`<img src=${l.picture} alt="" />` : svg(l.auto ? I.mdiAccountGroupOutline : I.mdiAccountOutline)}</span>`;
  }
  _faces() {
    const lanes = this.lanes.filter((l) => !l.auto), now = this._lane();
    if (!lanes.length) return "";
    return html`<div class="faces" role="radiogroup" aria-label=${this._t("show_for")}>${[null, ...lanes].map((l) => {
      const on = (l?.id || "") === now;
      return html`<button role="radio" aria-checked=${on} aria-label=${l ? l.name : this._t("everyone")} @click=${() => this._pickLane(l?.id || "")}>${this._face(l)}${on ? html`<span class="who cut">${l ? l.name : this._t("everyone")}</span>` : ""}</button>`;
    })}</div>`;
  }
  /** Verktøylinjen: hvor du er, og det du kan gjøre. */
  _bar() {
    const t = this._t, m = this.model, cfg = this._config, v = this._view;
    // Uken hører til måneden torsdagen ligger i, slik ukenumre regnes.
    const d = v === "week" ? D.addDays(D.startOfWeek(this._sel, this._f.firstWeekday), 3) : this._sel;
    const canAdd = cfg.allow_edit && (m.cals.some((c) => c.features & 1) || m.lists.some((l) => l.features & 1));
    const hidden = [...m.cals, ...m.lists].some((c) => this._hidden.has(c.entity));
    const here = v === "lists" || (v === "week" ? this._weekIndex(this._sel) === WEEKS_BACK : v === "month" ? D.monthsBetween(this._today, this._sel) === 0 : +this._sel === +this._today);
    return html`<div class="tools">
      <h2>${v === "lists" ? html`<b>${t("view_lists")}</b><span class="wk">${t("n_open", { n: this._openCount() })}</span>`
        : html`<b>${this._f.month(d)}</b><span class="wk">${d.getFullYear()}${cfg.show_week_numbers && v !== "month" ? ` · ${t("week")} ${D.isoWeek(d)}` : ""}</span>`}</h2>
      ${here ? "" : html`<button class="tod" aria-label=${t("go_today")} @click=${() => { this._haptic("light"); this._go(this._today); }}><span>${this._today.getDate()}</span></button>`}
      ${this._arrows(v)}
      <button aria-label=${t("search")} @click=${this._openSearch}>${svg(I.mdiMagnify)}</button>
      <button class=${hidden ? "flag" : ""} aria-label=${t("filter")} @click=${() => (this._sheet = { type: "filter" })}>${svg(I.mdiTuneVariant)}</button>
      ${canAdd ? html`<button class="plus" aria-label=${t(v === "lists" ? "new_todo" : "new_event")} @click=${this._addAny}><i>${svg(I.mdiPlus)}</i></button>` : ""}
    </div>`;
  }
  /** Piler for å bla. På telefon sveiper du, så der tar de ikke plass fra måneden. */
  _arrows(v) {
    if (!["day", "week", "month"].includes(v) || (this._full < 600 && !matchMedia("(hover: hover) and (pointer: fine)").matches)) return "";
    const n = v === "day" && this._days > 1 ? this._nDays(this._days) : this._t(`view_${v}`).toLowerCase();
    return html`<span class="nav">${[[-1, "prev", I.mdiChevronLeft], [1, "next", I.mdiChevronRight]].map(([dir, k, icon]) => html`<button title=${this._t(k, { n })} aria-label=${this._t(k, { n })} ?disabled=${!this._target(v, dir)} @click=${() => { this._haptic("light"); this._go(this._target(v, dir)); }}>${svg(icon)}</button>`)}</span>`;
  }
  /** Dagen ett steg frem eller tilbake fører til, eller ingenting når visningen ikke går lenger. */
  _target(v, dir) {
    if (v === "month") {
      const m = D.addMonths(this._sel, dir), n = D.monthsBetween(this._today, m);
      return n < -MONTHS_BACK || n >= MONTHS - MONTHS_BACK ? null : n === 0 ? this._today : m;
    }
    const d = v === "week" ? D.addDays(this._weekBase, (this._weekIndex(this._sel) + dir) * 7) : D.addDays(this._sel, dir * this._days), i = this._weekIndex(d);
    return i < 0 || i >= WEEKS ? null : v === "week" && i === WEEKS_BACK ? this._today : d;
  }
  /** Raden under fanene: hvem du ser på. Står lanene i kolonner, er kolonnene selv valget. */
  _under() {
    const faces = this._sideBySide(this._view) ? "" : this._faces();
    return faces ? html`<div class="under">${faces}</div>` : "";
  }
  _nDays(n) { return n === 1 ? this._t("n_days1") : this._t("n_days", { n }); }
  _setDays(n) {
    this._haptic("selection");
    this._pickedDays = n;
    try { localStorage.setItem(DAYS_KEY, String(n)); } catch { /* privat modus */ }
  }
  _weekIndex(d) { return Math.floor(D.daysBetween(this._weekBase, d) / 7); }
  _onWeek(i) {
    const start = D.addDays(this._weekBase, i * 7);
    const now = i === WEEKS_BACK;
    this._go(now ? this._today : this._view === "day" ? D.addDays(start, (this._sel.getDay() - this._f.firstWeekday + 7) % 7) : start);
  }
  _strip() {
    return html`<dagsplan-pager class="strip" .count=${WEEKS} .index=${this._weekIndex(this._sel)} @page=${(e) => this._onWeek(e.detail)}
      .renderPage=${(i) => Array.from({ length: 7 }, (_, n) => {
        const d = D.addDays(this._weekBase, i * 7 + n);
        const k = D.dayKey(d), ahead = this._view === "day" ? D.daysBetween(this._sel, d) : 0;
        const colors = [...new Set((this.model.days.get(k) || []).flatMap((e) => e.cals.map((c) => c.css)))].slice(0, 4);
        return html`<button class="${k === D.dayKey(this._today) ? "today" : ""} ${k === D.dayKey(this._sel) ? "sel" : ahead > 0 && ahead < this._days ? "also" : ""}" aria-label=${this._f.full(d)} aria-current=${k === D.dayKey(this._today) ? "date" : nothing}
          @click=${() => { this._haptic("selection"); this._go(d); }}><span class="w">${this._f.weekdayShort(d)}</span><span class="d">${d.getDate()}</span><span class="dots">${colors.map((c) => html`<i style="--c:${c}"></i>`)}</span></button>`;
      })}></dagsplan-pager>`;
  }

  _dur(ms) {
    const min = Math.max(1, Math.round(ms / 6e4)), h = Math.floor(min / 60), m = min % 60;
    return h ? `${h} ${this._t("h")}${m && h < 6 ? ` ${m} ${this._t("min")}` : ""}` : `${m} ${this._t("min")}`;
  }
  _when(e, day) {
    const t = this._t, f = this._f;
    if (e.todo) return e.allDay ? "" : f.time(e.start);
    const n = L.spanDays(e), a = day ? D.daysBetween(e.start, day) + 1 : 1;
    if (e.allDay) return n > 1 ? (day ? t("day_of", { a, b: n }) : t("until", { t: f.dayMonth(L.lastDay(e)) })) : t("all_day");
    if (n > 1 && day) {
      if (a === 1) return t("from", { t: f.time(e.start) });
      return a === n ? t("until", { t: f.time(e.end) }) : t("day_of", { a, b: n });
    }
    return this._config.show_end_time && e.end > e.start ? `${f.time(e.start)} – ${f.time(e.end)}` : f.time(e.start);
  }

  _item(e, day, opts = {}) {
    if (e.todo) return this._taskItem(e, day);
    const cfg = this._config, now = this._now, banner = L.isBanner(e), past = this._isPast(e), live = !e.allDay && e.start <= now && e.end > now;
    const soon = !e.allDay && e.start > now && e.start - now < 432e5 && cfg.show_countdown;
    const side = banner ? this._when(e, day) : live && cfg.show_countdown ? this._t("left", { t: this._dur(e.end - now) }) : soon ? this._t("in", { t: this._dur(e.start - now) }) : "";
    const names = cfg.show_calendar_name || opts.names ? e.cals.map((c) => c.name).join(", ") : "";
    return html`<button class="ev ${banner ? "banner" : ""} ${past && cfg.past_events === "dim" ? "past" : ""} ${live && !banner ? "now" : ""}" style=${styleMap(this._paint(e))} @click=${() => this._openEvent(e)}>
      <span class="grow"><span class="t">${e.summary || "–"}</span>
        ${banner && !names ? "" : html`<span class="sub">
          ${banner ? "" : html`<span>${svg(I.mdiClockOutline, "sm")}${opts.date ? `${this._f.dayMonth(e.start)}, ` : ""}${this._when(e, day)}</span>`}
          ${!banner && cfg.show_location && e.location ? html`<span>${svg(I.mdiMapMarkerOutline, "sm")}<span class="cut">${e.location.split(/[,\n]/)[0]}</span></span>` : ""}
          ${names ? html`<span class="tag" style="--c:${e.cals[0].css}">${names}</span>` : ""}</span>`}
        ${live && !banner && cfg.show_progress ? html`<span class="bar" style="display:block"><i style="width:${((now - e.start) / (e.end - e.start)) * 100}%"></i></span>` : ""}
      </span>${opts.date && banner ? html`<span class="side">${this._f.dayMonth(e.start)}</span>` : side ? html`<span class="side">${side}</span>` : ""}</button>`;
  }
  _repeatText(r) { const k = TASK_RULES[repeatKey(r)]; return k ? this._t(k) : this._t("custom_repeat"); }
  _checkBtn(list, item) {
    const done = item.status === "completed" || this._pending.has(item.uid);
    return html`<button class="check" role="checkbox" aria-checked=${done} aria-label=${item.summary} ?disabled=${item.wait} @click=${(ev) => { ev.stopPropagation(); this._toggle(list, item); }}><i>${svg(I.mdiCheck)}</i></button>`;
  }
  /** Knappen som viser hvor langt du er kommet, og deloppgavene når den er åpnet. */
  _subs(list, item) {
    const all = item.subs, open = this._unfold.has(item.uid), n = all.filter((s) => s.done).length;
    if (!all.length) return { btn: "", body: "" };
    const flip = (ev) => { ev.stopPropagation(); open ? this._unfold.delete(item.uid) : this._unfold.add(item.uid); this._haptic("selection"); this.requestUpdate(); };
    return {
      btn: html`<button class="prog ${n === all.length ? "all" : ""}" aria-expanded=${open} aria-label="${item.summary}: ${this._t("subs_n", { d: n, n: all.length })}" @click=${flip}>${n}/${all.length}${svg(I.mdiChevronDown)}</button>`,
      body: open ? html`<div class="subs" role="group" aria-label="${item.summary}: ${this._t("subs")}">${all.map((s, i) => html`<button class="pt" role="checkbox" aria-checked=${s.done} ?disabled=${item.wait || !(list.features & 4)} @click=${(ev) => { ev.stopPropagation(); this._check(list, item, i); }}><i>${svg(I.mdiCheck)}</i><span>${s.t}</span></button>`)}</div>` : "",
    };
  }
  _dueText(due) {
    const d = D.parseHaDate(due), n = D.daysBetween(this._today, d), time = D.isDateOnly(due) ? "" : ` ${this._f.time(d)}`;
    if (n < 0) return { late: true, text: this._t("overdue", { d: this._f.dayMonth(d) }) };
    return { text: (n === 0 ? this._t("due_today") : n === 1 ? this._t("due_tomorrow") : this._f.dayMonth(d)) + time };
  }
  /** Ansiktene til dem oppgaven gjelder. Den du allerede ser på, trenger ikke stå der. */
  _whos(item) {
    const now = this._lane(), who = this._tags.people.filter((l) => l.id !== now && item.who.includes(l.id));
    return who.length ? html`<span class="whos" role="img" aria-label="${this._t("who")}: ${who.map((l) => l.name).join(", ")}">${who.map((l) => this._face(l, "sm"))}</span>` : "";
  }
  _taskItem(e, day) {
    const due = this._dueText(e.todo.due), subs = this._subs(e.list, e.todo);
    return html`<div class="ev todo ${this._pending.has(e.todo.uid) ? "done" : ""} ${e.todo.wait ? "wait" : ""}" style="--c:${e.list.css}">${this._checkBtn(e.list, e.todo)}
      <button class="grow" @click=${() => this._openTodo(e.list, e.todo)}><span class="t">${e.summary}</span>
      ${due.late || !e.allDay || !day ? html`<span class="sub ${due.late ? "late" : ""}">${due.late || !day ? due.text : this._f.time(e.start)}</span>` : ""}</button>${this._whos(e.todo)}${subs.btn}${subs.body}</div>`;
  }
  _wx(d) {
    const w = this._store.forecast?.get(+D.startOfDay(d));
    return w ? html`<span class="wx"><ha-icon .icon=${`mdi:${WX[w.condition] || "weather-cloudy"}`}></ha-icon>${Math.round(w.temperature)}°</span>` : "";
  }
  _date(d) {
    const today = +d === +this._today;
    return html`<div class="date ${today ? "today" : ""}"><span class="w">${today ? this._t("today") : this._f.weekdayShort(d)}</span><span class="d">${d.getDate()}</span>${this._wx(d)}</div>`;
  }

  _agendaItems(d) {
    const cfg = this._config, today = +d === +this._today;
    let items = this._dayItems(d);
    if (cfg.multiday === "first") items = items.filter((e) => D.dayKey(e.start) === D.dayKey(d) || (+d === +this._listFrom && e.start < d));
    if (cfg.past_events === "hide") items = items.filter((e) => !this._isPast(e));
    return today ? [...this.model.overdue, ...items] : items;
  }
  _agendaView() {
    const cfg = this._config, t = this._t, m = this.model, rows = [];
    if (!m.loaded) return html`<div class="scroll agenda" style="padding:16px;display:grid;gap:12px;align-content:start">${[1, 2, 3, 4].map(() => html`<div class="skel"></div>`)}</div>`;
    let month = this._listFrom.getMonth(), week;
    for (let d = this._listFrom; d <= this._listTo; d = D.addDays(d, 1)) {
      const k = D.dayKey(d), items = this._agendaItems(d), today = +d === +this._today;
      if (!items.length && !today && !cfg.show_empty_days && k !== this._anchor) continue;
      const w = D.isoWeek(d);
      const newWeek = week !== undefined && w !== week, newMonth = d.getMonth() !== month;
      if (newMonth || (newWeek && cfg.show_week_numbers))
        rows.push({ k: `s${k}`, sep: html`<div class="weeksep">${newMonth ? html`<b>${this._f.month(d)}</b>` : ""}${cfg.show_week_numbers ? html`<span>${t("week")} ${w}</span>` : ""}</div>` });
      week = w; month = d.getMonth();
      rows.push({ k, d, items, today });
    }
    const end = D.daysBetween(this._today, this._listTo) >= this._listMax;
    return html`<div class="scroll agenda" @scroll=${this._onAgendaScroll}>
      ${repeat(rows, (r) => r.k, (r) => r.sep || html`<section class="day" data-day=${r.k}>${this._date(r.d)}<div class="items">
        ${r.items.length ? repeat(r.items, (e) => e.key, (e) => this._item(e, r.d)) : html`<div class="none">${t(r.today ? "nothing_today" : "nothing_day")}</div>`}</div></section>`)}
      ${end ? html`<div class="more">${t("no_more", { d: this._f.dayMonth(this._listTo) })}<div class="btns"><button class="btn" @click=${() => { this._listMax += 120; this._extend(); }}>${t("show_more")}</button></div></div>` : ""}
    </div>`;
  }

  /** Lanene side om side, bare når alle vises og visningen er valgt for det. */
  _sideBySide(view) { return this._lane() === "" && !(view === "day" && this._days > 1) && this._config.lane_views.includes(view) && this.lanes.length > 1 ? this.lanes.filter((l) => !l.ids.size || [...l.ids].some((x) => !this._hidden.has(x))) : null; }
  _laneChip(e, d, col) {
    const banner = L.isBanner(e), at = banner ? "" : e.start < d ? `–${this._f.time(e.end)}` : this._f.time(e.start);
    return html`<button class="lc ${banner && !e.todo ? "banner" : ""} ${e.todo ? "todo" : ""} ${this._isPast(e) ? "past" : ""}" style=${styleMap(this._paint(e))} aria-label="${at} ${e.summary}"
      @click=${(ev) => { ev.stopPropagation(); e.todo ? this._openTodo(e.list, e.todo) : this._openEvent(e); }}>${at ? html`<span class="h">${at}</span>` : ""}<span class="tx">${this._lines(e.summary, col - 19, 3, 13)}</span></button>`;
  }
  /** Navnene over kolonnene. Får ikke alle plass ved siden av ansiktet, settes de under. */
  _laneHead(lanes, col, day) {
    const tight = this._w && lanes.some((l) => this._wide(l.name, this._font?.m || 14, 500) > col - 48);
    return html`<div class="lh ${day ? "dg" : ""} ${tight ? "stack" : ""}" style="--n:${lanes.length}"><span></span>${lanes.map((l) => html`<button class="lt" ?disabled=${l.auto} @click=${() => this._pickLane(l.id)}>${this._face(l, "md")}<span class="cut">${l.name}</span></button>`)}</div>`;
  }
  _laneWeek(lanes) {
    const col = (this._w - 48) / lanes.length;
    return html`<div class="lanes" style="--n:${lanes.length}">${this._laneHead(lanes, col)}
      <dagsplan-pager class="week fill" .count=${WEEKS} .index=${this._weekIndex(this._sel)} @page=${(e) => this._onWeek(e.detail)} .renderPage=${(i) => Array.from({ length: 7 }, (_, n) => {
        const d = D.addDays(this._weekBase, i * 7 + n), k = D.dayKey(d);
        return html`<section class="lr ${+d === +this._today ? "today" : ""}" @click=${() => this._openDay(d)}>${this._date(d)}${lanes.map((l) => html`<div class="lcell">${(this._modelFor(l.id, true).days.get(k) || []).map((e) => this._laneChip(e, d, col))}</div>`)}</section>`;
      })}></dagsplan-pager></div>`;
  }
  _weekView() {
    const lanes = this._sideBySide("week");
    if (lanes) return this._laneWeek(lanes);
    return html`<dagsplan-pager class="week fill" .count=${WEEKS} .index=${this._weekIndex(this._sel)} @page=${(e) => this._onWeek(e.detail)} .renderPage=${(i) => Array.from({ length: 7 }, (_, n) => {
      const d = D.addDays(this._weekBase, i * 7 + n), items = this._dayItems(d);
      return html`<section class="wd ${+d === +this._today ? "today" : ""}" @click=${() => this._openDay(d)}>${this._date(d)}<div class="chips">${items.map((e) => {
        const banner = L.isBanner(e) && !e.todo;
        return html`<button class="chip ${banner ? "banner" : ""} ${e.todo ? "todo" : ""} ${this._isPast(e) ? "past" : ""}" style=${styleMap(this._paint(e))}
          @click=${(ev) => { ev.stopPropagation(); e.todo ? this._openTodo(e.list, e.todo) : this._openEvent(e); }}>${e.todo ? html`<i></i>` : ""}${L.isBanner(e) ? "" : html`<span class="h">${e.start < d ? `–${this._f.time(e.end)}` : this._f.time(e.start)}</span>`}<span class="run pad">${e.summary}</span></button>`;
      })}</div></section>`;
    })}></dagsplan-pager>`;
  }

  _monthView() {
    const first = this._f.firstWeekday, base = D.addMonths(this._today, -MONTHS_BACK), wk = D.startOfWeek(this._today, first);
    const cur = D.monthsBetween(this._today, this._sel) === 0;
    return html`<div class="month"><div class="mh"><span></span>${Array.from({ length: 7 }, (_, n) => { const d = D.addDays(wk, n); return html`<span class=${cur && d.getDay() === this._today.getDay() ? "on" : ""}>${this._f.weekdayShort(d)}</span>`; })}</div>
      <dagsplan-pager class="fill" .count=${MONTHS} .index=${D.monthsBetween(base, this._sel)} @page=${(e) => { const m = D.addMonths(base, e.detail); this._go(D.monthsBetween(m, this._today) === 0 ? this._today : m); }}
        .renderPage=${(i) => this._monthPage(D.addMonths(base, i))}></dagsplan-pager></div>`;
  }
  _monthPage(m) {
    const start = D.startOfWeek(m, this._f.firstWeekday), days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const weeks = Math.ceil((D.daysBetween(start, m) + days) / 7);
    const rowH = Math.max(60, (this._monthH || 480) / weeks), lanes = Math.max(1, Math.floor((rowH - 25) / 19));
    const col = this._w ? (this._w - (this._config.show_week_numbers ? 26 : 0)) / 7 : 0;
    return Array.from({ length: weeks }, (_, w) => {
      const ws = D.addDays(start, w * 7), bars = L.weekBars(this.model.all, ws);
      return html`<div class="mw"><div class="no">${this._config.show_week_numbers ? html`${this._t("week").toLowerCase()}<b>${D.isoWeek(D.addDays(ws, 3))}</b>` : ""}</div><div class="mg">
        ${Array.from({ length: 7 }, (_, n) => {
          const d = D.addDays(ws, n), more = bars.filter((b) => b.lane >= lanes && b.from <= n && b.to >= n).length;
          return html`<button class="mc ${d.getMonth() !== m.getMonth() ? "out" : ""} ${+d === +this._today ? "today" : ""} ${d.getDay() % 6 === 0 ? "we" : ""}" aria-label="${this._f.full(d)}, ${this._dayItems(d).length}" @click=${() => this._openDay(d)}>${more ? html`<small>+${more}</small>` : ""}<b>${d.getDate()}</b></button>`;
        })}
        ${bars.filter((b) => b.lane < lanes).map(({ e, from, to, lane, before, after }) => html`<span class="mb ${L.isBanner(e) && !e.todo ? "banner" : ""} ${e.todo ? "todo" : ""} ${before ? "before" : ""} ${after ? "after" : ""} ${this._isPast(e) ? "past" : ""}"
          style="--c:${e.cals[0].css};--f:${from};--n:${to - from + 1};--k:${lane}"><span class="run ${!col || this._wide(e.summary, 11) > col * (to - from + 1) - 10 ? "over" : ""}">${e.summary}</span></span>`)}
      </div></div>`;
    });
  }

  _dayView() {
    const d = this._sel, many = this._days, days = Array.from({ length: many }, (_, i) => D.addDays(d, i)), lanes = this._sideBySide("day"), n = lanes?.length || many;
    const timed = (m, x) => L.dayColumns((m.days.get(D.dayKey(x)) || []).filter((e) => !L.isBanner(e)), x);
    // En kolonne er en dag, eller en lane når bare én dag vises.
    const cols = lanes ? lanes.map((l) => ({ day: d, items: timed(this._modelFor(l.id, true), d) })) : days.map((x) => ({ day: x, items: timed(this.model, x) }));
    const hours = this._w - 64, mins = this._now.getHours() * 60 + this._now.getMinutes(), id = this._dayAnim?.id || 0, now = days.findIndex((x) => +x === +this._today);
    return html`${lanes ? this._laneHead(lanes, hours / n, true) : ""}
      ${many > 1 ? html`<div class="lh dg dn ${hours / n < 104 ? "stack" : ""}" style="--n:${n}"><span></span>${days.map((x) => html`<div class="lt ${+x === +this._today ? "today" : ""}"><span>${this._f.weekdayShort(x)} <b>${x.getDate()}</b></span>${this._wx(x)}</div>`)}</div>` : ""}
      ${many > 1 ? this._allDays(days, now) : this._allDay(d)}
      <div class="scroll timeline" @touchstart=${this._swStart} @touchend=${this._swEnd}>${repeat([id], (x) => x, () => html`
        <div class="hours ${n > 1 ? "smal" : ""} ${id ? `inn-${this._dayAnim.dir}` : ""}" @click=${(e) => this._slot(e, lanes ? [d] : days)}>
          ${Array.from({ length: 25 }, (_, h) => html`<div class="hr" style="--t:${h}"><span>${this._f.hour(new Date(2020, 0, 1, h % 24))}</span></div>`)}
          ${cols.slice(1).map((_, i) => html`<div class="lsep" style="left:${((i + 1) / n) * 100}%"></div>`)}
          ${cols.flatMap(({ day, items }, i) => items.map((x) => this._block(x, day, (i + x.col / x.cols) / n, 1 / (n * x.cols), hours, n > 1)))}
          ${now >= 0 ? html`<div class="nowline" style="--a:${mins};${many > 1 ? `left:calc(${(now / n) * 100}% - 2px);right:${(1 - (now + 1) / n) * 100}%` : ""}"></div>` : ""}
        </div>`)}</div>`;
  }
  /** Én hendelse på tidslinjen. Tittelen får linjene det er høyde til, og klokkeslettet tar det som er igjen. */
  _block({ e, top, bottom }, day, x, w, hours, slim) {
    const small = slim ? 11 : 12, sub = small * 1.25, bare = e.todo && hours * w < 70;
    const room = hours * w - 3 - (e.todo ? (bare ? 11 : slim ? 28 : 44) : slim ? 12 : 22), high = ((bottom - top) / 60) * 54 - 2 - (e.todo ? 3 : slim ? 6 : 8);
    const set = (size, ratio, time = true) => {
      const line = size * ratio, timed = time && !e.todo && high >= line + sub, max = Math.max(1, Math.floor((high - (timed ? sub : 0)) / line));
      const r = this._font && this._w && room > 14 ? fit(e.summary, room - 1, max, this._font.width(`500 ${size}px`)) : null;
      return { size, line, ratio, timed, max, n: r?.lines.length || 1, cut: !r || r.cut, hard: r?.hard, title: r?.lines.map((l) => html`<span class="ln">${l} </span>`) };
    };
    // Tittelen går foran klokkeslettet, og litt mindre skrift er bedre enn en kuttet tittel.
    const size = slim ? 13 : this._font?.m || 14, first = set(size, 1.25);
    const tries = first.cut || first.hard ? [first, ...[[size, 1.25, false], ...(slim ? [[11.5, 1.15], [11.5, 1.15, false], [10.5, 1.15]] : [])].map((x) => set(...x))] : [first];
    const s = tries.find((x) => !x.cut && !x.hard) || tries.find((x) => !x.cut) || first;
    const one = s.cut && s.max === 1, { timed, line } = s, title = one || !s.title ? html`<span class="run over">${e.summary}</span>` : s.title;
    let when = this._when(e, day);
    if (this._w && this._wide(when, small) > room - 1) when = e.start >= day ? this._f.time(e.start) : `–${this._f.time(e.end)}`;
    else if (!slim && e.location && this._config.show_location) when += ` · ${e.location.split(/[,\n]/)[0]}`;
    const left = Math.floor((high - s.n * line) / sub);
    return html`<button class="block ${e.todo ? "todo" : ""} ${this._isPast(e) ? "past" : ""}" style="--c:${e.cals[0].css};--a:${top};--b:${bottom};--x:${x};--w:${w};--fs:${s.size}px;--lh:${s.ratio}" aria-label="${this._when(e, day)} ${e.summary}"
      @click=${(ev) => { ev.stopPropagation(); e.todo ? this._openTodo(e.list, e.todo) : this._openEvent(e); }}>${e.todo && !bare ? html`<i></i>` : ""}<span class="t">${title}</span>${timed ? html`<span class="s">${this._lines(when, room, Math.max(1, Math.min(2, left)), small)}</span>` : ""}</button>`;
  }
  _allDay(d) {
    const top = [...(+d === +this._today ? this.model.overdue : []), ...this._dayItems(d).filter((e) => L.isBanner(e))];
    return top.length ? html`<div class="allday">${repeat(top, (e) => e.key, (e) => this._item(e, d))}</div>` : "";
  }
  /** Heldags over flere dager: én stripe som strekker seg så langt hendelsen varer. */
  _allDays(days, now) {
    // Litt mindre skrift er bedre enn en kuttet tittel.
    const text = (s, room) => {
      const r = this._font && this._w ? fit(s, room - 1, 3, this._font.width("400 13px")) : null, small = r && (r.cut || r.hard);
      return html`<span style=${small ? "font-size:11.5px" : ""}>${this._lines(s, room, 3, small ? 11.5 : 13)}</span>`;
    };
    const bars = L.weekBars([...(now >= 0 ? this.model.overdue.map((e) => ({ ...e, start: this._today, end: D.addDays(this._today, 1), allDay: true, late: true })) : []), ...this.model.all.filter(L.isBanner)], days[0], days.length);
    const n = days.length, col = (this._w - 64 - 3 * (n - 1)) / n;
    return bars.length ? html`<div class="allday flere" style="--n:${days.length}">${bars.map(({ e, from, to, lane, before, after }) => html`<button class="ab ${e.todo ? "todo" : ""} ${e.late ? "late" : ""} ${before ? "before" : ""} ${after ? "after" : ""}" style="--c:${e.cals[0].css};grid-column:${from + 1}/${to + 2};grid-row:${lane + 1}" aria-label=${e.summary}
      @click=${() => (e.todo ? this._openTodo(e.list, e.todo) : this._openEvent(e))}>${e.todo ? html`<i></i>` : ""}${text(e.summary, col * (to - from + 1) + 3 * (to - from) - 14 - (e.todo ? 19 : 0))}</button>`)}</div>` : "";
  }
  _swStart(e) { const t = e.touches[0]; this._sw = { x: t.clientX, y: t.clientY }; }
  _swEnd(e) {
    const t = e.changedTouches[0], dx = t.clientX - (this._sw?.x ?? t.clientX), dy = t.clientY - (this._sw?.y ?? t.clientY);
    if (Math.abs(dx) > 60 && Math.abs(dy) < 50) { this._haptic("selection"); this._go(D.addDays(this._sel, dx < 0 ? this._days : -this._days)); }
  }
  _slot(e, days) {
    if (!this._config.allow_edit || !this.model.cals.some((c) => c.features & 1)) return;
    const box = e.currentTarget.getBoundingClientRect(), d = days[Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - box.left) / box.width) * days.length)))], y = e.clientY - box.top, half = Math.min(46, Math.floor((y / 54) * 2));
    this._newEvent(new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(half / 2), (half % 2) * 30));
  }

  _listsView() {
    const lists = this._shownLists();
    return html`<div class="scroll">${lists.length ? repeat(lists, (l) => l.entity, (l) => this._listCard(l)) : html`<div class="empty">${svg(I.mdiCheckboxMarkedCircleOutline)}<b>${this._t("empty_list")}</b></div>`}</div>`;
  }
  _listCard(l) {
    const t = this._t, cfg = this._config, items = this._items(l.entity) && this._itemsFor(l.entity, this._listLane()), typed = this._typed[l.entity] || "";
    const open = (items || []).filter((i) => i.status === "needs_action" || this._pending.has(i.uid)), done = (items || []).filter((i) => i.status === "completed" && !this._pending.has(i.uid));
    if (cfg.todo_sort === "alpha") open.sort((a, b) => a.summary.localeCompare(b.summary, this._f.lang));
    if (cfg.todo_sort === "due") open.sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));
    const q = typed.trim().toLowerCase();
    const hits = q && cfg.show_suggestions && l.features & 4 ? done.filter((i) => !i.repeat && i.summary.toLowerCase().includes(q)).sort((a, b) => b.summary.toLowerCase().startsWith(q) - a.summary.toLowerCase().startsWith(q)).slice(0, 8) : [];
    // Skriver du @, foreslås navnene.
    const at = typed.match(/(^|\s)@([\p{L}\p{N}]*)$/u), names = at ? this._tags.people.filter((x) => x.name.toLowerCase().startsWith(at[2].toLowerCase()) && x.name.toLowerCase() !== at[2].toLowerCase()) : [];
    const canAdd = l.features & 1 && cfg.allow_edit, showDone = this._open[l.entity], max = this._open[`${l.entity}#`] || 30;
    return html`<section class="list" style="--c:${l.css}">
      <header><ha-icon .icon=${l.icon || "mdi:clipboard-list-outline"}></ha-icon><h3 class="cut">${l.name}</h3>${open.length ? html`<span>${t("n_open", { n: open.length })}</span>` : ""}</header>
      ${canAdd ? html`<form class="addrow" @submit=${(e) => { e.preventDefault(); this._addTo(l, typed); }}>
        <input .value=${typed} placeholder=${t("add_to", { l: l.name })} aria-label=${t("add_to", { l: l.name })} enterkeyhint="done" autocomplete="off" @input=${(e) => (this._typed = { ...this._typed, [l.entity]: e.target.value })} />
        <button class=${q ? "on" : ""} aria-label=${t("add")}>${svg(I.mdiPlus)}</button></form>` : ""}
      ${names.length ? html`<div class="sugg" aria-label=${t("who")}>${names.map((x) => html`<button @click=${(e) => { this._typed = { ...this._typed, [l.entity]: `${typed.slice(0, typed.length - at[2].length)}${x.name} ` }; e.currentTarget.closest(".list").querySelector("input").focus(); }}>${this._face(x, "sm")}${x.name}</button>`)}</div>` : ""}
      ${hits.length ? html`<div class="sugg" aria-label=${t("again")}>${hits.map((i) => html`<button @click=${() => this._addTo(l, i.summary)}>${svg(I.mdiHistory, "sm")}${i.summary}</button>`)}</div>` : ""}
      ${items && !open.length ? html`<div class="hint">${t("empty_list")}. ${canAdd && !done.length ? t("empty_list_hint") : ""}</div>` : ""}
      ${repeat(open, (i) => i.uid, (i) => this._row(l, i))}
      ${cfg.show_completed && done.length ? html`<button class="fold" aria-expanded=${!!showDone} @click=${() => (this._open = { ...this._open, [l.entity]: !showDone })}><span class="grow">${t("completed")} (${done.length})</span>${svg(I.mdiChevronDown)}</button>
        ${showDone ? html`${repeat(done.slice(0, max), (i) => i.uid, (i) => this._row(l, i))}
          ${done.length > max ? html`<button class="fold" @click=${() => (this._open = { ...this._open, [`${l.entity}#`]: max + 100 })}>${t("showmore_n", { n: done.length - max })}</button>` : ""}
          ${l.features & 2 && cfg.allow_edit ? html`<button class="clear" @click=${() => this._confirm(t("clear_q", { n: done.length }), t("clear_completed"), () => this._todoCall("remove_completed_items", l.entity, {}))}>${t("clear_completed")}</button>` : ""}` : ""}` : ""}
    </section>`;
  }
  _row(l, i) {
    const due = i.due && i.status !== "completed" ? this._dueText(i.due) : null, subs = this._subs(l, i);
    return html`<div class="row ${i.status === "completed" || this._pending.has(i.uid) ? "done" : ""} ${i.wait ? "wait" : ""}">${this._checkBtn(l, i)}
      <button class="grow" @click=${() => this._openTodo(l, i)}><span class="grow"><span class="t">${i.summary}</span>${i.description ? html`<span class="n2">${i.description}</span>` : ""}</span>${this._whos(i)}${due ? html`<span class="due ${due.late ? "late" : ""}">${i.repeat ? html`${svg(I.mdiRepeat)}<span class="vh">${this._repeatText(i.repeat)}. </span>` : ""}${due.text}</span>` : ""}</button>${subs.btn}${subs.body}</div>`;
  }
}
