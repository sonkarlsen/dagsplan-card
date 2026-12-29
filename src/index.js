import { DagsplanPager } from "./pager.js";
import { DagsplanSheet } from "./sheet.js";
import { DagsplanCard } from "./card.js";
import { DagsplanCardEditor } from "./editor.js";

const def = (n, c) => customElements.get(n) || customElements.define(n, c);
def("dagsplan-pager", DagsplanPager);
def("dagsplan-sheet", DagsplanSheet);
def("dagsplan-card-editor", DagsplanCardEditor);
def("dagsplan-card", DagsplanCard);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "dagsplan-card"))
  window.customCards.push({
    type: "dagsplan-card", name: "Dagsplan", preview: true,
    description: /^(nb|nn|no|da)/.test(navigator.language || "") ? "Kalendere og gjøremål på én side, laget for telefon." : "Calendars and to-do lists on one page, made for phones.",
    documentationURL: "https://github.com/sonkarlsen/dagsplan-card",
    getEntitySuggestion: (_hass, id) => (/^(calendar|todo)\./.test(id) ? { config: { type: "custom:dagsplan-card", [id.startsWith("todo.") ? "todo_lists" : "calendars"]: [{ entity: id }] } } : null),
  });

console.info(`%c DAGSPLAN %c ${__VERSION__} `, "background:#3c5a6b;color:#fff;border-radius:4px 0 0 4px", "background:#dfe5e8;color:#1c2529;border-radius:0 4px 4px 0");
