import { LitElement, html, css } from "lit";
import { repeat } from "lit/directives/repeat.js";
import * as I from "./icons.js";
import { svg } from "./icons.js";
import { DEFAULTS, VIEWS, PALETTE, cssColor, normalizeConfig } from "./config.js";
import { translator } from "./text.js";

const nb = {
  lanes: "Lanes", add_lane: "Legg til lane", none_lane: "Med lanes samler du kalendere og lister for hver person eller gruppe.", new_lane: "Ny lane", person: "Bruker i Home Assistant", lane_name: "Eget navn", l_calendars: "Kalendere i denne lanen", l_todo_lists: "Lister i denne lanen", always: "Vis alltid, også når bare én person vises",
  h_person: "Gir navn og bilde, og lar kortet kjenne igjen hvem som er logget inn.", h_lane_name: "Uten navn brukes navnet til brukeren.", h_rest: "Kalendere og lister uten lane vises for alle, og samles under «Øvrige» i uken. Én enkelt oppgave knytter du til en person når du åpner den, eller ved å skrive @navn.", n_cal: "{n} kalendere", n_list: "{n} lister", n_cal1: "1 kalender", n_list1: "1 liste", no_user: "Denne personen er ikke knyttet til en innlogging, så kortet kan ikke følge den.",
  g_lanes: "Hvordan lanes brukes", follow_user: "Faner som følger den som er logget inn", lane_views: "Faner med lanes side om side",
  calendars: "Kalendere", todo_lists: "Gjøremålslister", add_calendar: "Legg til kalender", add_list: "Legg til liste", none_cal: "Ingen kalendere er lagt til.", none_list: "Ingen lister er lagt til.",
  up: "Flytt opp", down: "Flytt ned", remove: "Fjern",
  name: "Navn", color: "Farge", icon: "Ikon", show_in_calendar: "Vis oppgaver med frist i kalenderen",
  g_look: "Utseende", g_views: "Visninger", g_events: "Hendelser", g_lists: "Lister", g_phone: "Plass på skjermen",
  title: "Overskrift", views: "Faner som vises", start_view: "Åpne på", event_style: "Hendelser vises som", density: "Tetthet", weather_entity: "Værvarsel",
  days_to_show: "Dager som hentes om gangen", show_empty_days: "Vis dager uten planer", show_week_numbers: "Vis ukenummer", day_start_hour: "Dagen begynner klokken",
  multiday: "Hendelser over flere dager", past_events: "Hendelser som er ferdige", merge_duplicates: "Slå sammen like hendelser fra flere kalendere", show_end_time: "Vis sluttid", show_location: "Vis sted", show_calendar_name: "Vis navn på kalenderen", show_countdown: "Vis tid igjen", show_progress: "Vis fremdrift på det som pågår",
  lists_beside: "Vis listene ved siden av kalenderen på nettbrett som ligger", todo_sort: "Rekkefølge", show_completed: "Vis fullførte", show_suggestions: "Foreslå ting du har hatt på listen før", allow_edit: "Kan legge til og endre fra kortet",
  height: "Høyde", bottom_space: "Ledig plass nederst", haptics: "Vibrer ved trykk",
  h_lane_icon: "Uten ikon brukes bildet til personen.", h_lane_nopic: "Personen har ikke noe bilde i Home Assistant. Velg et ikon, eller legg inn et bilde på personen.", h_lane_icon0: "Vises som merke for lanen.", h_bottom_space: "Plassen under navbaren finnes av seg selv. Øk denne hvis noe likevel blir dekket.", h_height: "Kortet passer best i en visning av typen Panel.", h_color: "Uten valg brukes kalenderens farge i Home Assistant.",
  o_agenda: "Agenda", o_day: "Dag", o_week: "Uke", o_month: "Måned", o_lists: "Lister", o_block: "Fargede felt", o_line: "Tynn strek", o_comfortable: "Luftig", o_compact: "Tett",
  o_every: "Vis på hver dag", o_first: "Vis bare første dag", o_dim: "Ton ned", o_show: "Vis som vanlig", o_hide: "Skjul", o_none: "Som i listen", o_alpha: "Alfabetisk", o_due: "Etter frist", o_full: "Fyll skjermen", o_auto: "Etter innhold",
};
const en = {
  lanes: "Lanes", add_lane: "Add lane", none_lane: "Lanes gather calendars and lists for each person or group.", new_lane: "New lane", person: "Home Assistant user", lane_name: "Custom name", l_calendars: "Calendars in this lane", l_todo_lists: "Lists in this lane", always: "Always show, also when only one person is shown",
  h_person: "Gives name and picture, and lets the card recognise who is logged in.", h_lane_name: "Without a name, the user's name is used.", h_rest: "Calendars and lists without a lane are shown to everyone, and gathered under “Other” in the week. Link a single task to a person when you open it, or by typing @name.", n_cal: "{n} calendars", n_list: "{n} lists", n_cal1: "1 calendar", n_list1: "1 list", no_user: "This person isn't linked to a login, so the card can't follow them.",
  g_lanes: "How lanes are used", follow_user: "Tabs that follow the logged-in user", lane_views: "Tabs with lanes side by side",
  calendars: "Calendars", todo_lists: "To-do lists", add_calendar: "Add calendar", add_list: "Add list", none_cal: "No calendars added.", none_list: "No lists added.",
  up: "Move up", down: "Move down", remove: "Remove",
  name: "Name", color: "Color", icon: "Icon", show_in_calendar: "Show tasks with a due date in the calendar",
  g_look: "Appearance", g_views: "Views", g_events: "Events", g_lists: "Lists", g_phone: "Space on screen",
  title: "Heading", views: "Tabs to show", start_view: "Open on", event_style: "Show events as", density: "Density", weather_entity: "Weather forecast",
  days_to_show: "Days to load at a time", show_empty_days: "Show days without plans", show_week_numbers: "Show week numbers", day_start_hour: "Day starts at",
  multiday: "Events over several days", past_events: "Finished events", merge_duplicates: "Merge identical events from several calendars", show_end_time: "Show end time", show_location: "Show location", show_calendar_name: "Show calendar name", show_countdown: "Show time left", show_progress: "Show progress on current events",
  lists_beside: "Show the lists beside the calendar on tablets in landscape", todo_sort: "Order", show_completed: "Show completed", show_suggestions: "Suggest things you've had on the list before", allow_edit: "Allow adding and editing from the card",
  height: "Height", bottom_space: "Free space at the bottom", haptics: "Vibrate on tap",
  h_lane_icon: "Without an icon, the person's picture is used.", h_lane_nopic: "This person has no picture in Home Assistant. Choose an icon, or add a picture to the person.", h_lane_icon0: "Shown as the badge for the lane.", h_bottom_space: "Space for a navbar is found automatically. Increase this if something is still covered.", h_height: "The card fits best in a Panel view.", h_color: "Without a choice, the calendar's color in Home Assistant is used.",
  o_agenda: "Agenda", o_day: "Day", o_week: "Week", o_month: "Month", o_lists: "Lists", o_block: "Colored blocks", o_line: "Thin line", o_comfortable: "Airy", o_compact: "Compact",
  o_every: "Show on every day", o_first: "Show on the first day only", o_dim: "Dim", o_show: "Show as usual", o_hide: "Hide", o_none: "As in the list", o_alpha: "Alphabetical", o_due: "By due date", o_full: "Fill the screen", o_auto: "Follow content",
};

/** Skjemafeltene (ha-form) lastes først når et innebygd kort åpner sin editor. Dette utløser det. */
async function loadForm() {
  if (customElements.get("ha-form") && customElements.get("ha-entity-picker")) return;
  try {
    const h = await window.loadCardHelpers?.();
    const card = await h?.createCardElement({ type: "entities", entities: [] });
    await card?.constructor?.getConfigElement?.();
  } catch { /* skjemaet dukker opp når Home Assistant selv laster det */ }
}

export class DagsplanCardEditor extends LitElement {
  static properties = { hass: { attribute: false }, lovelace: { attribute: false }, _config: { state: true }, _openRow: { state: true }, _ready: { state: true } };
  static styles = css`
    :host { display: block; color: var(--primary-text-color); }
    section { margin-bottom: 20px; }
    h3 { font-size: 16px; font-weight: 500; margin: 0 0 8px; }
    .rows { border: 1px solid var(--divider-color); border-radius: var(--ha-border-radius-lg, 12px); overflow: hidden; margin-bottom: 8px; }
    .row + .row { border-top: 1px solid var(--divider-color); }
    .top { display: flex; align-items: center; min-height: 52px; padding: 0 4px 0 0; }
    button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
    button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
    .name { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 8px 12px; text-align: left; min-height: 52px; }
    .name span { min-width: 0; } .name b { font-weight: 400; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .name small { color: var(--secondary-text-color); font-size: 12px; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dot { width: 16px; height: 16px; border-radius: 5px; background: var(--c); flex: none; }
    .face { width: 34px; height: 34px; border-radius: 50%; flex: none; display: grid; place-items: center; overflow: hidden; --mdc-icon-size: 20px; background: color-mix(in srgb, var(--c) 25%, transparent); box-shadow: inset 0 0 0 2px var(--c); } .face img { width: 100%; height: 100%; object-fit: cover; }
    .add { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 48px; border: 1px dashed var(--outline-color, var(--divider-color)); border-radius: var(--ha-border-radius-lg, 12px); color: var(--primary-color); font-weight: 500; }
    .ic { width: 40px; height: 44px; display: grid; place-items: center; color: var(--secondary-text-color); padding: 0; }
    .ic:disabled { opacity: .25; }
    .i { width: 20px; height: 20px; fill: currentColor; display: block; }
    .open { padding: 4px 12px 14px; }
    .no { color: var(--secondary-text-color); margin: 0 0 8px; font-size: 14px; }
  `;
  constructor() { super(); loadForm().then(() => (this._ready = true)); }
  setConfig(config) { normalizeConfig(config); this._config = config; }
  _t(k) { return (/^(nb|nn|no|da)/.test(this.hass?.locale?.language || this.hass?.language || "") ? nb : en)[k] ?? k; }

  _count(k, list) { const n = list?.length || 0; return n === 1 ? this._t(`${k}1`) : this._t(k).replace("{n}", n); }

  _fire(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config } }));
  }
  _list(key) { const v = this._config[key]; return (Array.isArray(v) ? v : v ? [v] : []).map((e) => (typeof e === "string" ? { entity: e } : e)); }
  _setList(key, list) { this._fire({ ...this._config, [key]: list }); }

  /** Bare det som avviker fra standard lagres, så YAML-en forblir kort. */
  _changed(ev) {
    ev.stopPropagation();
    const next = { ...this._config };
    for (const [k, v] of Object.entries(ev.detail.value)) {
      const d = DEFAULTS[k];
      const same = Array.isArray(d) && k !== "views" ? v?.length === d.length && d.every((x) => v.includes(x)) : k === "views" ? VIEWS.every((x) => v?.includes(x)) || !v?.length : v === d || (d === "" && !v) || v === undefined || v === null;
      if (same) delete next[k]; else next[k] = Array.isArray(d) ? VIEWS.filter((x) => v?.includes(x)) : v;
    }
    this._fire(next);
  }

  _opts(...v) { return v.map((value) => ({ value, label: this._t(`o_${value}`) })); }
  _schema() {
    const pick = (name, ...v) => ({ name, selector: { select: { mode: "dropdown", options: this._opts(...v) } } });
    const yes = (...names) => names.map((name) => ({ name, selector: { boolean: {} } }));
    const views = this._config.views?.length ? VIEWS.filter((v) => this._config.views.includes(v)) : VIEWS;
    const group = (name, icon, schema, open) => ({ type: "expandable", name, title: this._t(name), flatten: true, icon, ...(open ? { expanded: true } : {}), schema });
    const many = (name, ...v) => ({ name, selector: { select: { multiple: true, mode: "list", options: this._opts(...v) } } });
    return [
      ...(this._config.lanes?.length ? [group("g_lanes", "mdi:account-group-outline", [many("follow_user", ...views), many("lane_views", ...views.filter((v) => v === "week" || v === "day"))])] : []),
      group("g_views", "mdi:view-carousel-outline", [
        { name: "views", selector: { select: { multiple: true, mode: "list", options: this._opts(...VIEWS) } } },
        pick("start_view", ...views),
        { name: "days_to_show", selector: { number: { min: 3, max: 60, step: 1, mode: "slider" } } },
        { name: "day_start_hour", selector: { number: { min: 0, max: 12, step: 1, mode: "slider" } } },
        ...yes("show_empty_days", "show_week_numbers"),
      ]),
      group("g_look", "mdi:palette-outline", [
        { name: "title", selector: { text: {} } }, pick("event_style", "block", "line"), pick("density", "comfortable", "compact"),
        { name: "weather_entity", selector: { entity: { filter: { domain: "weather" } } } },
      ]),
      group("g_events", "mdi:calendar-text-outline", [
        pick("multiday", "every", "first"), pick("past_events", "dim", "show", "hide"),
        ...yes("show_end_time", "show_location", "show_calendar_name", "show_countdown", "show_progress", "merge_duplicates"),
      ]),
      group("g_lists", "mdi:format-list-checks", [pick("todo_sort", "none", "alpha", "due"), ...yes("lists_beside", "show_completed", "show_suggestions")]),
      group("g_phone", "mdi:cellphone", [
        pick("height", "full", "auto"), { name: "bottom_space", selector: { number: { min: 0, max: 160, step: 4, mode: "slider", unit_of_measurement: "px" } } }, ...yes("allow_edit", "haptics"),
      ]),
    ];
  }

  _rows(key, domain) {
    const list = this._list(key), todo = key === "todo_lists", base = todo ? this._list("calendars").length : 0;
    const move = (i, n) => { const l = [...list]; [l[i], l[i + n]] = [l[i + n], l[i]]; this._openRow = undefined; this._setList(key, l); };
    const schema = [{ name: "name", selector: { text: {} } }, { name: "color", selector: { ui_color: {} } }, ...(todo ? [{ name: "icon", selector: { icon: {} } }, { name: "show_in_calendar", selector: { boolean: {} } }] : [])];
    return html`<section><h3>${this._t(key)}</h3>
      ${list.length ? html`<div class="rows">${repeat(list, (e) => e.entity, (e, i) => {
        const id = `${key}${e.entity}`, st = this.hass.states[e.entity], open = this._openRow === id;
        return html`<div class="row"><div class="top">
          <button class="name" aria-expanded=${open} @click=${() => (this._openRow = open ? undefined : id)}><i class="dot" style="--c:${cssColor(e.color || PALETTE[(base + i) % PALETTE.length])}"></i><span><b>${e.name || st?.attributes.friendly_name || e.entity}</b><small>${e.entity}</small></span></button>
          <button class="ic" aria-label=${this._t("up")} ?disabled=${i === 0} @click=${() => move(i, -1)}>${svg(I.mdiArrowUp)}</button>
          <button class="ic" aria-label=${this._t("down")} ?disabled=${i === list.length - 1} @click=${() => move(i, 1)}>${svg(I.mdiArrowDown)}</button>
          <button class="ic" aria-label="${this._t("remove")} ${e.name || st?.attributes.friendly_name || e.entity}" @click=${() => this._setList(key, list.filter((_, n) => n !== i))}>${svg(I.mdiClose)}</button></div>
          ${open ? html`<div class="open"><ha-form .hass=${this.hass} .data=${{ show_in_calendar: true, ...e }} .schema=${schema} .computeLabel=${(s) => this._t(s.name)} .computeHelper=${(s) => (s.name === "color" && !todo ? this._t("h_color") : undefined)}
            @value-changed=${(ev) => {
              ev.stopPropagation();
              const v = Object.fromEntries(Object.entries({ ...e, ...ev.detail.value }).filter(([k, x]) => x !== undefined && x !== null && x !== "" && !(k === "show_in_calendar" && x === true)));
              this._setList(key, list.map((o, n) => (n === i ? v : o)));
            }}></ha-form></div>` : ""}</div>`;
      })}</div>` : html`<p class="no">${this._t(todo ? "none_list" : "none_cal")}</p>`}
      <ha-form .hass=${this.hass} .data=${{ add: "" }} .schema=${[{ name: "add", selector: { entity: { filter: { domain }, exclude_entities: list.map((e) => e.entity) } } }]} .computeLabel=${() => this._t(todo ? "add_list" : "add_calendar")}
        @value-changed=${(ev) => { ev.stopPropagation(); const entity = ev.detail.value.add; if (entity && !list.some((e) => e.entity === entity)) this._setList(key, [...list, { entity }]); }}></ha-form>
    </section>`;
  }

  _lanes() {
    const lanes = this._config.lanes || [], set = (l) => { const { lanes: _, ...rest } = this._config; this._fire(l.length ? { ...rest, lanes: l } : rest); };
    const move = (i, n) => { const l = [...lanes]; [l[i], l[i + n]] = [l[i + n], l[i]]; this._openRow = undefined; set(l); };
    const names = (key) => this._list(key).map((e) => ({ value: e.entity, label: e.name || this.hass.states[e.entity]?.attributes.friendly_name || e.entity }));
    const cals = names("calendars"), lists = names("todo_lists");
    return html`<section><h3>${this._t("lanes")}</h3>
      ${lanes.length ? html`<div class="rows">${lanes.map((l, i) => {
        const id = `lane${i}`, open = this._openRow === id, p = this.hass.states[l.person], name = l.name || p?.attributes.friendly_name || this._t("new_lane"), pic = p?.attributes.entity_picture;
        const first = this._list("calendars").findIndex((c) => (l.calendars || []).includes(c.entity));
        const color = l.color || (first >= 0 ? this._list("calendars")[first].color || PALETTE[first % PALETTE.length] : "grey");
        const schema = [{ name: "person", selector: { entity: { filter: { domain: "person" } } } }, { name: "lane_name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } },
          ...(cals.length ? [{ name: "l_calendars", selector: { select: { multiple: true, mode: "list", options: cals } } }] : []), ...(lists.length ? [{ name: "l_todo_lists", selector: { select: { multiple: true, mode: "list", options: lists } } }] : []),
          { name: "color", selector: { ui_color: {} } }, { name: "always", selector: { boolean: {} } }];
        const data = { person: l.person, lane_name: l.name, l_calendars: l.calendars || [], l_todo_lists: l.todo_lists || [], color: l.color, icon: l.icon, always: !!l.always };
        return html`<div class="row"><div class="top">
          <button class="name" aria-expanded=${open} @click=${() => (this._openRow = open ? undefined : id)}><i class="face" style="--c:${cssColor(color)}">${l.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : pic ? html`<img src=${this.hass.hassUrl ? this.hass.hassUrl(pic) : pic} alt="" />` : svg(I.mdiAccountOutline)}</i><span><b>${name}</b><small>${this._count("n_cal", l.calendars)}, ${this._count("n_list", l.todo_lists)}</small></span></button>
          <button class="ic" aria-label=${this._t("up")} ?disabled=${i === 0} @click=${() => move(i, -1)}>${svg(I.mdiArrowUp)}</button>
          <button class="ic" aria-label=${this._t("down")} ?disabled=${i === lanes.length - 1} @click=${() => move(i, 1)}>${svg(I.mdiArrowDown)}</button>
          <button class="ic" aria-label="${this._t("remove")} ${name}" @click=${() => { this._openRow = undefined; set(lanes.filter((_, n) => n !== i)); }}>${svg(I.mdiClose)}</button></div>
          ${open ? html`<div class="open"><ha-form .hass=${this.hass} .data=${data} .schema=${schema} .computeLabel=${(s) => this._t(s.name)}
            .computeHelper=${(s) => (s.name === "person" ? this._t(p && !p.attributes.user_id ? "no_user" : "h_person") : s.name === "lane_name" ? this._t("h_lane_name") : s.name === "icon" ? this._t(pic ? "h_lane_icon" : l.person ? "h_lane_nopic" : "h_lane_icon0") : undefined)}
            @value-changed=${(ev) => {
              ev.stopPropagation();
              const v = ev.detail.value, order = (all, picked) => all.map((o) => o.value).filter((x) => picked?.includes(x));
              const next = { person: v.person, name: v.lane_name, calendars: order(cals, v.l_calendars), todo_lists: order(lists, v.l_todo_lists), color: v.color, icon: v.icon, always: v.always };
              set(lanes.map((o, n) => (n === i ? Object.fromEntries(Object.entries(next).filter(([, x]) => x && (!Array.isArray(x) || x.length))) : o)));
            }}></ha-form></div>` : ""}</div>`;
      })}</div><p class="no">${this._t("h_rest")}</p>` : html`<p class="no">${this._t("none_lane")}</p>`}
      <button class="add" @click=${() => { this._openRow = `lane${lanes.length}`; set([...lanes, {}]); }}>${svg(I.mdiPlus)}${this._t("add_lane")}</button>
    </section>`;
  }

  render() {
    if (!this.hass || !this._config) return "";
    const help = { bottom_space: "h_bottom_space", height: "h_height" };
    return html`${this._rows("calendars", "calendar")}${this._rows("todo_lists", "todo")}${this._lanes()}
      <ha-form .hass=${this.hass} .data=${{ ...DEFAULTS, ...this._config }} .schema=${this._schema()} .computeLabel=${(s) => this._t(s.name)} .computeHelper=${(s) => help[s.name] && this._t(help[s.name])} @value-changed=${this._changed}></ha-form>`;
  }
}
