import { html, nothing } from "lit";
import * as D from "./date.js";
import * as L from "./layout.js";
import * as I from "./icons.js";
import { svg } from "./icons.js";
import { readSubs } from "./subs.js";
import { anchored, fromKeyed, nextDue, readRepeat, repeatKey, TASK_RULES } from "./repeat.js";

const RULES = { daily: "FREQ=DAILY", weekly: "FREQ=WEEKLY", biweekly: "FREQ=WEEKLY;INTERVAL=2", monthly: "FREQ=MONTHLY", yearly: "FREQ=YEARLY" };
/** Valget en regel svarer til. Kalendere skriver den samme regelen litt ulikt. */
const ruleKey = (rule) => {
  const norm = (r) => r.toUpperCase().split(";").filter((p) => p && p !== "INTERVAL=1" && !p.startsWith("WKST=")).sort().join(";"), at = norm(rule || "");
  return at ? Object.keys(RULES).find((k) => norm(RULES[k]) === at) || "custom" : "";
};

/** Arkene: se, lage, endre, søke og filtrere. */
export const sheetMixin = (Base) => class extends Base {
  _closeSheet() { this.renderRoot.querySelector("dagsplan-sheet")?.close(); }
  _openEvent(e) { this._sheet = { type: "event", e }; }
  _openDay(d) { this._sheet = { type: "day", d }; }
  _confirm(text, yes, run) { this._sheet = { type: "confirm", text, yes, run }; }
  _openSearch() { this._q = ""; this._sheet = { type: "search" }; this._ensure(D.addMonths(this._today, -6), D.addMonths(this._today, 12)); }
  _addAny() {
    if (this._view === "lists" || !this.model.cals.some((c) => c.features & 1)) return this._newTodo();
    const now = new Date(), d = this._sel, same = +d === +this._today;
    this._newEvent(new Date(d.getFullYear(), d.getMonth(), d.getDate(), same ? Math.min(23, now.getHours() + 1) : 12));
  }

  _remember(kind, id) { try { if (id) localStorage.setItem(`dagsplan-card:${kind}`, id); return localStorage.getItem(`dagsplan-card:${kind}`); } catch { return null; } }
  _newEvent(start) {
    // Står du i din egen lane, foreslås en av dine kalendere først.
    const own = this.lanes.find((l) => l.id === this._lane()), all = this.model.cals.filter((c) => c.features & 1), mine = own ? all.filter((c) => own.ids.has(c.entity)) : [];
    const can = mine.length ? mine : all, last = this._remember("cal"), end = new Date(+start + 36e5);
    this._draft = {
      entity: (can.find((c) => c.entity === last) || can[0])?.entity, summary: "", allDay: false, location: "", description: "", repeat: "",
      d1: D.dayKey(start), t1: D.timeValue(start), d2: D.dayKey(end), t2: D.timeValue(end),
    };
    this._err = "";
    this._sheet = { type: "edit" };
  }
  /** Kopiene av hendelsen som kan endres (4) eller slettes (2) fra Home Assistant. */
  _copies(e, bit) { return e.copies.filter((c) => c.uid && (e.cals.find((x) => x.entity === c.entity)?.features || 0) & bit); }
  _names(cals) { return new Intl.ListFormat(this._f.lang, { type: "conjunction" }).format(cals.map((c) => c.name)); }
  /** Kjører det samme på alle kopiene, og henter kalenderne på nytt også når noe går galt underveis. */
  async _onCopies(list, msg, range) {
    try {
      for (const c of list) await this._hass.callWS({ ...msg, entity_id: c.entity, uid: c.uid, ...(range === undefined || !c.recurrence_id ? {} : { recurrence_id: c.recurrence_id, recurrence_range: range }) });
    } finally { for (const c of list) this._store.refresh(c.entity); }
  }
  /** Hvorfor noe ikke kan endres. Kalendere som bare kan legge til, som CalDAV og iCloud, er vanlige. */
  _limits(e) {
    if (!this._config.allow_edit) return "";
    const can = new Set([...this._copies(e, 4), ...this._copies(e, 2)].map((c) => c.entity)), no = e.cals.filter((c) => !can.has(c.entity));
    if (!no.length) return "";
    return html`<p class="mute why">${this._t(no.length < e.cals.length ? "limit_some" : no.every((c) => c.features & 1) ? "limit_add" : "limit_read", { l: this._names(no) })}</p>`;
  }
  _editEvent(e) {
    const rule = e.rrule?.replace(/^RRULE:/, "") || "";
    this._draft = {
      orig: e, entity: e.entity, summary: e.summary, allDay: e.allDay, location: e.location, description: e.description, rrule: rule,
      repeat: ruleKey(rule),
      d1: D.dayKey(e.start), t1: D.timeValue(e.start), d2: D.dayKey(e.allDay ? D.addDays(e.end, -1) : e.end), t2: D.timeValue(e.end),
    };
    if (e.allDay) Object.assign(this._draft, { t1: "12:00", t2: "13:00" });
    this._err = "";
    this._sheet = { type: "edit" };
  }
  _newTodo() {
    const own = this.lanes.find((l) => l.id === this._lane()), all = this.model.lists.filter((l) => l.features & 1), mine = own ? all.filter((l) => own.ids.has(l.entity)) : [], can = mine.length ? mine : all, last = this._remember("list");
    const entity = (can.find((c) => c.entity === last) || can[0])?.entity;
    this._draft = { entity, summary: "", description: "", who: own && !own.auto && !own.always && entity && !this._inLane(entity, own.id) ? [own.id] : [], d: this._view === "lists" || +this._sel === +this._today ? "" : D.dayKey(this._sel), t: "", repeat: "", subs: [], sub: "" };
    this._err = "";
    this._sheet = { type: "todo" };
  }
  _openTodo(list, item) {
    if (item.wait) return this._toast(this._t("saving", { t: item.summary }));
    const timed = item.due && !D.isDateOnly(item.due), at = item.due ? D.parseHaDate(item.due) : null;
    this._draft = { orig: item, entity: list.entity, summary: item.summary, description: item.description || "", who: [...item.who], d: at ? D.dayKey(at) : "", t: timed ? D.timeValue(at) : "", repeat: repeatKey(item.repeat), subs: item.subs.map((s) => ({ ...s })), sub: "" };
    this._err = "";
    this._sheet = { type: "todo" };
  }
  _set(patch) { Object.assign(this._draft, patch); this._err = ""; this.requestUpdate(); }

  /** Flytter slutten sammen med starten, så varigheten står. */
  _moveStart(patch) {
    const dr = this._draft, at = (d, t) => new Date(`${d}T${t}`), len = at(dr.d2, dr.t2) - at(dr.d1, dr.t1);
    Object.assign(dr, patch);
    if (!dr.d1 || !dr.t1) return this.requestUpdate();
    const end = new Date(+at(dr.d1, dr.t1) + Math.max(len, 0));
    this._set({ d2: D.dayKey(end), t2: D.timeValue(end) });
  }

  async _run(fn) {
    if (this._busy) return;
    this._busy = true;
    this._err = "";
    this.requestUpdate();
    try { await fn(); this._haptic("success"); this._closeSheet(); } catch (e) { this._haptic("failure"); this._err = this._t("failed", { e: e?.message || e?.code || String(e) }); }
    this._busy = false;
    this.requestUpdate();
  }
  _saveEvent(range) {
    const dr = this._draft, o = dr.orig, s = new Date(`${dr.d1}T${dr.t1 || "00:00"}`), e = new Date(`${dr.d2}T${dr.t2 || "00:00"}`);
    if (dr.allDay ? dr.d2 < dr.d1 : !(e > s)) { this._err = this._t("end_before_start"); return this.requestUpdate(); }
    if (o?.recurrence_id && range === undefined) { this._sheet = { type: "series", mode: "edit" }; return; }
    const ev = { summary: dr.summary.trim(), dtstart: dr.allDay ? dr.d1 : D.toHaDateTime(s), dtend: dr.allDay ? D.dayKey(D.addDays(D.fromKey(dr.d2), 1)) : D.toHaDateTime(e) };
    if (dr.location.trim() || o) ev.location = dr.location.trim();
    if (dr.description.trim() || o) ev.description = dr.description.trim();
    const rule = dr.repeat && ruleKey(dr.rrule) === dr.repeat ? dr.rrule : RULES[dr.repeat];
    if (rule && range !== "") ev.rrule = rule;
    return this._run(async () => {
      if (o) await this._onCopies(this._copies(o, 4), { type: "calendar/event/update", event: ev }, range);
      else { await this._hass.callWS({ type: "calendar/event/create", entity_id: dr.entity, event: ev }); this._remember("cal", dr.entity); this._store.refresh(dr.entity); }
      if (this._view !== "month" && !o) this._go(D.startOfDay(s));
    });
  }
  _deleteEvent(e, range) {
    return this._run(() => this._onCopies(this._copies(e, 2), { type: "calendar/event/delete" }, range));
  }
  /** Regelen slik den skal lagres. Uten frist er det ingenting å regne fra. */
  _rule(hand) {
    const dr = this._draft, o = dr.orig, r = fromKeyed(dr.repeat) || hand;
    if (!r || !dr.d) return null;
    const same = o?.repeat && o.due && repeatKey(o.repeat) === repeatKey(r) && D.dayKey(D.parseHaDate(o.due)) === dr.d;
    return same ? o.repeat : anchored(r, D.fromKey(dr.d));
  }
  _repeatField(f) {
    if (!(f & 64) || !(f & 48)) return "";
    const t = this._t, d = this._draft, r = this._rule(), day = (k) => this._f.dayLong(D.fromKey(k));
    const keys = ["", ...Object.keys(TASK_RULES)], own = d.repeat && !keys.includes(d.repeat) ? [d.repeat] : [];
    const b = r && nextDue(d.d, r, D.fromKey(d.d)), c = r && nextDue(b, r, D.fromKey(b));
    return html`<label class="f"><span>${t("repeat")}</span><select class="in" id="gjentas" @change=${(e) => this._set({ repeat: e.target.value, ...(e.target.value && !d.d ? { d: D.dayKey(this._today) } : {}) })}>${[...keys, ...own].map((k) => html`<option value=${k} ?selected=${k === d.repeat}>${t(k ? TASK_RULES[k] || "custom_repeat" : "never")}</option>`)}</select>${r ? html`<small class="mute">${t("repeat_then", { a: day(d.d), b: day(b), c: day(c) })}</small>` : ""}</label>`;
  }
  /** Punktene under oppgaven. Limer du inn flere linjer, blir hver av dem et punkt. */
  _subsField(f, can) {
    const t = this._t, d = this._draft;
    if (!(f & 64) || (!can && !d.subs.length)) return "";
    const put = (i, s) => this._set({ subs: d.subs.map((x, n) => (n === i ? { ...x, ...s } : x)) });
    const add = (text) => { const now = text.split("\n").map((x) => x.replace(/^\s*(?:[-*+•]|\d+[.)])\s+(?:\[[ xX]\]\s*)?/, "").trim()).filter(Boolean); this._set({ subs: [...d.subs, ...now.map((x) => ({ t: x, done: false }))], sub: "" }); };
    return html`<div class="f"><span>${t("subs")}</span>${d.subs.map((s, i) => html`<div class="subf"><button type="button" class="pt" role="checkbox" aria-checked=${s.done} aria-label=${s.t} ?disabled=${!can} @click=${() => put(i, { done: !s.done })}><i>${svg(I.mdiCheck)}</i></button><input class="in" .value=${s.t} ?disabled=${!can} aria-label="${t("subs")} ${i + 1}" autocomplete="off" enterkeyhint="done" @input=${(e) => put(i, { t: e.target.value })} @keydown=${(e) => e.key === "Enter" && e.target.blur()} />${can ? html`<button type="button" aria-label=${t("sub_del", { t: s.t })} @click=${() => this._set({ subs: d.subs.filter((_, n) => n !== i) })}>${svg(I.mdiMinusCircleOutline)}</button>` : ""}</div>`)}
      ${can ? html`<div class="subf"><input class="in" id="delny" .value=${d.sub} placeholder=${t("sub_add")} aria-label=${t("sub_add")} autocomplete="off" enterkeyhint="next" @input=${(e) => this._set({ sub: e.target.value })} @keydown=${(e) => { if (e.key === "Enter" && d.sub.trim()) { e.preventDefault(); add(d.sub); } }} @paste=${(e) => { const x = e.clipboardData?.getData("text") || ""; if (/\n\s*\S/.test(x)) { e.preventDefault(); add(`${d.sub}${x}`); } }} /><button type="button" aria-label=${t("add")} ?disabled=${!d.sub.trim()} @click=${() => { add(d.sub); this.renderRoot.querySelector("#delny")?.focus(); }}>${svg(I.mdiPlus)}</button></div>` : ""}</div>`;
  }
  async _saveTodo() {
    const dr = this._draft;
    if (dr.sent) return;
    const l = this.model.lists.find((x) => x.entity === dr.entity), f = l.features, data = {}, old = dr.orig?.raw;
    // Et @navn skrevet i tittelen teller likt som å velge personen.
    const typed = this._tags.read(dr.summary.trim()), hand = readRepeat(dr.description.trim()), more = readSubs(hand.text);
    const w = this._tags.write(typed.text || dr.summary.trim(), more.text, [...new Set([...dr.who, ...typed.who])], !!(f & 64), this._rule(hand.rule), [...dr.subs, ...more.subs, { t: dr.sub, done: false }]);
    if (f & 64 && (w.note || old?.description)) data.description = w.note;
    if (f & 48) {
      if (dr.d && dr.t && f & 32) data.due_datetime = `${dr.d} ${dr.t}:00`;
      else if (dr.d && f & 16) data.due_date = dr.d;
      else if (dr.d) data.due_datetime = `${dr.d} 12:00:00`;
      else if (dr.orig?.due) data[f & 16 ? "due_date" : "due_datetime"] = null;
    }
    const name = w.title, o = dr.orig, due = data.due_datetime?.replace(" ", "T") ?? data.due_date ?? null;
    const item = { ...(o ? { uid: o.uid } : {}), summary: name, ...("description" in data ? { description: data.description } : {}), ...("due_date" in data || "due_datetime" in data ? { due } : {}) };
    dr.sent = true;
    if (!o) this._remember("list", l.entity);
    this._haptic("success");
    this._closeSheet();
    const saved = this._save(l, item, () => (o
      ? this._todoCall("update_item", l.entity, { item: o.uid, ...(name !== old.summary || !Object.keys(data).length ? { rename: name } : {}), ...data })
      : this._todoCall("add_item", l.entity, { item: name, ...data })));
    if (!o) this._showNew(l, item);
    try { await saved; } catch (e) {
      // Skjemaet kommer tilbake med alt du skrev. Holder du på med noe annet, venter det til du er ferdig.
      await new Promise((r) => setTimeout(r, 400));
      dr.sent = false;
      const text = this._t("not_saved", { t: dr.summary.trim(), e: e?.message || e?.code || String(e) });
      this._haptic("failure");
      this._lost.push(() => { this._draft = dr; this._err = text; this._sheet = { type: "todo" }; });
      if (this._sheet) this._toast(text); else this._lost.shift()();
    }
  }
  /** Går til dagen den nye oppgaven står på, eller sier fra når den ikke synes der du er. */
  _showNew(l, raw) {
    const item = this._tags.parse(raw), lists = this._view === "lists", day = raw.due && D.startOfDay(D.parseHaDate(raw.due));
    const inList = (lists || this._beside) && !this._hidden.has(l.entity) && this._isFor(l.entity, item, this._listLane()), inCal = !lists && day && l.show_in_calendar !== false && !this._hidden.has(l.entity) && this._isFor(l.entity, item, this._lane());
    if (inCal && this._view !== "month" && day >= this._today) this._go(day);
    if (!inList && !inCal) this._toast(this._t("added_under", { t: item.summary, n: item.who.length ? this._tags.people.filter((p) => item.who.includes(p.id)).map((p) => p.name).join(", ") : l.name }));
  }

  _renderSheet() {
    const s = this._sheet;
    if (!s) return "";
    const r = this[`_sheet_${s.type}`](s);
    return html`<dagsplan-sheet .label=${r.label} ?tall=${r.tall} @closed=${() => { this._sheet = undefined; this.updateComplete.then(() => this._lost.shift()?.()); }}>
      <div slot="head" class="sh">${r.head ?? html`<h3>${r.label}</h3><button class="x" aria-label=${this._t("close")} @click=${this._closeSheet}>${svg(I.mdiClose)}</button>`}</div>
      ${this._err && s.type !== "event" ? html`<p class="err" role="alert">${this._err}</p>` : ""}${r.body}</dagsplan-sheet>`;
  }

  _sheet_event({ e }) {
    const t = this._t, f = this._f, n = L.spanDays(e), last = L.lastDay(e), cal = e.cals[0], links = e.description.split(/(https?:\/\/[^\s<>"]+)/);
    const when = e.allDay ? (n > 1 ? `${f.full(e.start)} – ${f.full(last).toLowerCase()}` : f.full(e.start)) : n > 1 ? `${f.full(e.start)} ${f.time(e.start)} – ${f.full(e.end).toLowerCase()} ${f.time(e.end)}` : f.full(e.start);
    const edit = this._config.allow_edit, canEdit = edit && this._copies(e, 4).length > 0, del = edit ? this._copies(e, 2) : [];
    return {
      label: e.summary, head: html`<span class="grow">${e.cals.map((c) => html`<span class="tag mute" style="--c:${c.css}">${c.name}</span>`)}</span><button class="x" aria-label=${t("close")} @click=${this._closeSheet}>${svg(I.mdiClose)}</button>`,
      body: html`<div class="big" style="--c:${cal.css}">${e.summary}</div>
        <div class="fact">${svg(I.mdiClockOutline)}<p>${when}${!e.allDay && n === 1 ? html`<br /><b>${f.time(e.start)} – ${f.time(e.end)}</b> <span class="mute">(${this._dur(e.end - e.start)})</span>` : e.allDay ? html`<br /><span class="mute">${t("all_day")}</span>` : ""}</p></div>
        ${e.location ? html`<div class="fact">${svg(I.mdiMapMarkerOutline)}<p>${e.location}<br /><a href="https://maps.apple.com/?q=${encodeURIComponent(e.location)}" target="_blank" rel="noreferrer">${t("open_map")}</a></p></div>` : ""}
        ${e.rrule || e.recurrence_id ? html`<div class="fact">${svg(I.mdiRepeat)}<p>${t((ruleKey(e.rrule?.replace(/^RRULE:/, "")) || "custom").replace("custom", "custom_repeat"))}</p></div>` : ""}
        ${e.description ? html`<div class="fact">${svg(I.mdiTextLong)}<p>${links.map((p, i) => (i % 2 ? html`<a href=${p} target="_blank" rel="noreferrer">${p}</a>` : p))}</p></div>` : ""}
        ${canEdit || del.length ? html`<div class="btns">
          ${canEdit ? html`<button class="btn" @click=${() => this._editEvent(e)}>${svg(I.mdiPencilOutline)}${t("edit")}</button>` : ""}
          ${del.length ? html`<button class="btn bad" @click=${() => { this._err = ""; this._sheet = e.recurrence_id ? { type: "series", mode: "delete", e } : { type: "confirm", text: del.length > 1 ? t("delete_from_q", { l: this._names(e.cals.filter((c) => del.some((x) => x.entity === c.entity))) }) : t("delete_event_q"), yes: t("delete"), run: () => this._deleteEvent(e), own: true }; }}>${svg(I.mdiTrashCanOutline)}${t("delete")}</button>` : ""}</div>` : ""}
        ${this._limits(e)}`,
    };
  }
  _sheet_series({ mode, e }) {
    const t = this._t, go = (range) => (mode === "delete" ? this._deleteEvent(e, range) : this._saveEvent(range));
    return { label: t(mode === "delete" ? "delete" : "edit"), body: html`<p>${t(mode === "delete" ? "delete_series_q" : "edit_series_q")}</p><div class="btns col">
      <button class="btn ${mode === "delete" ? "bad" : ""}" @click=${() => go("")}>${t("only_this")}</button><button class="btn ${mode === "delete" ? "bad" : ""}" @click=${() => go("THISANDFUTURE")}>${t("this_future")}</button><button class="btn" @click=${this._closeSheet}>${t("cancel")}</button></div>` };
  }
  _sheet_confirm({ text, yes, run, own }) {
    return { label: yes, body: html`<p>${text}</p><div class="btns col"><button class="btn bad" @click=${() => (own ? run() : this._run(run))}>${yes}</button><button class="btn" @click=${this._closeSheet}>${this._t("cancel")}</button></div>` };
  }
  _formHead(label, ok, save, word) {
    return html`<button class="txt" style="font-weight:400;margin-left:-10px" @click=${this._closeSheet}>${this._t("cancel")}</button><h3 style="text-align:center">${label}</h3><button class="txt" ?disabled=${!ok || this._busy} @click=${save}>${word}</button>`;
  }
  _pick(list, cur, set) {
    return html`<div class="pick">${list.map((c) => html`<button type="button" aria-pressed=${c.entity === cur} style="--c:${c.css}" @click=${() => set(c.entity)}><span class="cut">${c.name}</span></button>`)}</div>`;
  }
  _kind(now) {
    const m = this.model;
    if (this._draft.orig || !m.cals.some((c) => c.features & 1) || !m.lists.some((l) => l.features & 1)) return "";
    const swap = (to) => { if (to === now) return; const s = this._draft.summary; to === "todo" ? this._newTodo() : (this._newEvent(new Date(this._sel.getFullYear(), this._sel.getMonth(), this._sel.getDate(), 12))); this._draft.summary = s; };
    return html`<div class="seg"><button aria-pressed=${now === "event"} @click=${() => swap("event")}>${this._t("event")}</button><button aria-pressed=${now === "todo"} @click=${() => swap("todo")}>${this._t("todo")}</button></div>`;
  }
  _sheet_edit() {
    const t = this._t, d = this._draft, label = t(d.orig ? "edit_event" : "new_event"), cals = this.model.cals.filter((c) => c.features & 1), to = cals.find((c) => c.entity === d.entity);
    return {
      label, tall: true, head: this._formHead(label, d.summary.trim(), () => this._saveEvent(), t(d.orig ? "save" : "add")),
      body: html`${this._kind("event")}
        <label class="f"><input class="in" id="tittel" .value=${d.summary} placeholder=${t("title")} aria-label=${t("title")} autocomplete="off" enterkeyhint="done" @input=${(e) => this._set({ summary: e.target.value })} /></label>
        ${d.orig ? "" : html`<div class="f"><span>${t("which_calendar")}</span>${this._pick(cals, d.entity, (entity) => this._set({ entity }))}${to && !(to.features & 4) ? html`<p class="mute why">${t("limit_new", { l: to.name })}</p>` : ""}</div>`}
        <button class="sw plain" role="switch" aria-checked=${d.allDay} @click=${() => this._set({ allDay: !d.allDay })}><span class="grow">${t("all_day")}</span><span class="tg"></span></button>
        <div class="f" style="margin-top:10px"><span>${t("starts")}</span><div class="two ${d.allDay ? "one" : ""}"><input class="in" type="date" aria-label=${t("starts")} .value=${d.d1} @change=${(e) => this._moveStart({ d1: e.target.value })} />${d.allDay ? "" : html`<input class="in" type="time" aria-label="${t("starts")}, ${t("clock")}" .value=${d.t1} @change=${(e) => this._moveStart({ t1: e.target.value })} />`}</div></div>
        <div class="f"><span>${t("ends")}</span><div class="two ${d.allDay ? "one" : ""}"><input class="in" type="date" aria-label=${t("ends")} .value=${d.d2} min=${d.d1} @change=${(e) => this._set({ d2: e.target.value })} />${d.allDay ? "" : html`<input class="in" type="time" aria-label="${t("ends")}, ${t("clock")}" .value=${d.t2} @change=${(e) => this._set({ t2: e.target.value })} />`}</div></div>
        <label class="f"><span>${t("repeat")}</span><select class="in" @change=${(e) => this._set({ repeat: e.target.value })}>${["", ...Object.keys(RULES), ...(d.repeat === "custom" ? ["custom"] : [])].map((r) => html`<option value=${r} ?selected=${r === d.repeat}>${t(r === "" ? "never" : r === "custom" ? "custom_repeat" : r)}</option>`)}</select></label>
        <label class="f"><span>${t("location")}</span><input class="in" .value=${d.location} autocomplete="off" @input=${(e) => this._set({ location: e.target.value })} /></label>
        <label class="f"><span>${t("notes")}</span><textarea class="in" .value=${d.description} @input=${(e) => this._set({ description: e.target.value })}></textarea></label>`,
    };
  }
  _sheet_todo() {
    const t = this._t, d = this._draft, lists = this.model.lists.filter((l) => l.features & 1), l = this.model.lists.find((x) => x.entity === d.entity), f = l?.features || 0, label = t(d.orig ? "edit_todo" : "new_todo");
    const can = this._config.allow_edit && (!d.orig || f & 4);
    return {
      label, head: this._formHead(label, can && d.summary.trim(), () => this._saveTodo(), t(d.orig ? "save" : "add")),
      body: html`${this._kind("todo")}
        <label class="f"><input class="in" id="tittel" .value=${d.summary} ?disabled=${!can} placeholder=${t("title")} aria-label=${t("title")} autocomplete="off" enterkeyhint="done" @input=${(e) => this._set({ summary: e.target.value })} @keydown=${(e) => e.key === "Enter" && d.summary.trim() && this._saveTodo()} /></label>
        ${d.orig ? "" : html`<div class="f"><span>${t("which_list")}</span>${this._pick(lists, d.entity, (entity) => this._set({ entity }))}</div>`}
        ${can && this._tags.people.length ? html`<div class="f"><span>${t("who")}</span><div class="pick">${this._tags.people.map((p) => { const on = d.who.includes(p.id); return html`<button type="button" class="p" aria-pressed=${on} style="--c:${p.css}" @click=${() => this._set({ who: on ? d.who.filter((x) => x !== p.id) : [...d.who, p.id] })}>${this._face(p, "sm")}<span class="cut">${p.name}</span></button>`; })}</div>${d.who.length ? "" : html`<small class="mute">${t("who_none")}</small>`}</div>` : ""}
        ${f & 48 ? html`<div class="f"><span>${t("due")}</span><div class="two ${d.d && f & 32 ? "" : "one"}"><input class="in" type="date" aria-label=${t("due")} .value=${d.d} @change=${(e) => this._set({ d: e.target.value, ...(e.target.value ? {} : { repeat: "" }) })} />${d.d && f & 32 ? html`<input class="in" type="time" aria-label=${t("clock")} .value=${d.t} @change=${(e) => this._set({ t: e.target.value })} />` : ""}</div>
          <div class="pick" style="margin-top:8px">${[["due_today", 0], ["due_tomorrow", 1]].map(([k, n]) => { const v = D.dayKey(D.addDays(this._today, n)); return html`<button style="--c:var(--primary-color)" aria-pressed=${d.d === v} @click=${() => this._set({ d: v })}>${t(k)}</button>`; })}${d.d ? html`<button style="--c:var(--disabled-color)" @click=${() => this._set({ d: "", t: "", repeat: "" })}>${t("no_due")}</button>` : ""}</div></div>` : ""}
        ${this._subsField(f, can)}
        ${can ? this._repeatField(f) : ""}
        ${f & 64 ? html`<label class="f"><span>${t("notes")}</span><textarea class="in" .value=${d.description} @input=${(e) => this._set({ description: e.target.value })}></textarea></label>` : ""}
        ${d.orig && f & 2 && can ? html`<div class="btns"><button class="btn bad" @click=${() => this._confirm(t("delete_todo_q"), t("delete"), () => this._todoCall("remove_item", d.entity, { item: [d.orig.uid] }))}>${svg(I.mdiTrashCanOutline)}${t("delete")}</button></div>` : ""}`,
    };
  }
  _sheet_day({ d }) {
    const items = this._dayItems(d), t = this._t;
    return { label: this._f.full(d), body: html`<div class="hits">${items.length ? items.map((e) => this._item(e, d, { names: true })) : html`<p class="mute">${t("nothing_day")}</p>`}</div>
      ${this._config.allow_edit && this.model.cals.some((c) => c.features & 1) ? html`<div class="btns"><button class="btn" @click=${() => { this._sel = d; this._newEvent(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)); }}>${svg(I.mdiPlus)}${t("new_event")}</button></div>` : ""}` };
  }
  _sheet_filter() {
    const t = this._t, flip = (id) => {
      const h = new Set(this._hidden);
      h.has(id) ? h.delete(id) : h.add(id);
      this._hidden = h; this._model = undefined; this._haptic("selection");
      try { localStorage.setItem("dagsplan-card:hidden", JSON.stringify([...h])); } catch { /* privat modus */ }
    };
    const row = (c) => html`<button class="sw ${this._hidden.has(c.entity) ? "off" : ""}" role="switch" style="--c:${c.css}" aria-checked=${!this._hidden.has(c.entity)} @click=${() => flip(c.entity)}><span class="grow cut">${c.name}</span><span class="tg"></span></button>`;
    const { cals, lists } = this.model;
    const days = this._config.views.includes("day") ? html`<div class="sec">${t("days_label")}</div><div class="days" role="radiogroup" aria-label=${t("days_label")}>${Array.from({ length: this._maxDays }, (_, i) => i + 1).map((n) => html`<button role="radio" aria-checked=${n === this._days} aria-label=${this._nDays(n)} @click=${() => this._setDays(n)}>${n}</button>`)}</div>` : "";
    return { label: t("filter"), body: html`${days}${cals.length ? html`<div class="sec">${t("calendars")}</div>${cals.map(row)}` : ""}${lists.length ? html`<div class="sec">${t("lists")}</div>${lists.map(row)}` : ""}` };
  }
  _sheet_search() {
    const t = this._t, q = (this._q || "").trim().toLowerCase(), has = (...s) => s.some((x) => x && x.toLowerCase().includes(q)), today = this._today;
    const ev = q ? this._modelFor("").events.filter((e) => has(e.summary, e.location, e.description)) : [];
    const hits = [...ev.filter((e) => e.end >= today), ...ev.filter((e) => e.end < today).reverse()].slice(0, 40);
    const todos = q ? this.model.lists.flatMap((list) => (this._items(list.entity) || []).filter((i) => i.status === "needs_action" && has(i.summary, i.description, ...i.subs.map((s) => s.t))).map((i) => ({ list, i }))) : [];
    return { label: t("search"), tall: true, body: html`<label class="f"><input class="in" type="search" .value=${this._q || ""} placeholder=${t("search_hint")} aria-label=${t("search_hint")} autocomplete="off" @input=${(e) => { this._q = e.target.value; this.requestUpdate(); }} /></label>
      ${q && !hits.length && !todos.length ? html`<p class="mute">${t("no_hits")}</p>` : ""}
      <div class="hits">${todos.map(({ list, i }) => html`<div class="ev todo" style="--c:${list.css}">${this._checkBtn(list, i)}<button class="grow" @click=${() => this._openTodo(list, i)}><span class="t">${i.summary}</span><span class="sub">${list.name}</span></button>${this._whos(i)}</div>`)}${hits.map((e) => this._item(e, null, { date: true, names: true }))}</div>` };
  }
};
