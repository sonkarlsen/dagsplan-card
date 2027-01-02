import { readRepeat, writeRepeat } from "./repeat.js";
import { readSubs, writeSubs } from "./subs.js";

// Home Assistant har ikke noe felt for hvem en oppgave gjelder. Kortet skriver derfor @Navn
// i notatet, eller i tittelen når listen ikke har notat. Det tåler at navnet skrives for hånd
// i andre apper, og merket vises som et ansikt i stedet for tekst.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const first = (s) => s.split(/\s+/)[0];

export function tagger(lanes) {
  const people = lanes.filter((l) => !l.auto && !l.always), ids = new Map(), words = new Map();
  for (const l of people) for (const n of [l.name, l.personName].filter(Boolean)) {
    if (!ids.has(n.toLowerCase())) ids.set(n.toLowerCase(), l.id);
    const w = first(n).toLowerCase();
    words.set(w, words.has(w) && words.get(w) !== l.id ? null : l.id);
  }
  // Fornavn alene holder så lenge bare én har det.
  for (const [w, id] of words) if (id !== null && !ids.has(w)) ids.set(w, id);
  const names = [...ids.keys()].sort((a, b) => b.length - a.length);
  const re = names.length ? new RegExp(`(^|\\s)@(${names.map(esc).join("|")})(?![\\p{L}\\p{N}_-])`, "giu") : null;
  const read = (text) => {
    const who = [];
    if (!re || !text?.includes("@")) return { text: text || "", who };
    const rest = text.replace(re, (_, sp, n) => { const id = ids.get(n.toLowerCase()); if (!who.includes(id)) who.push(id); return sp; });
    return { text: who.length ? rest.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+$/gm, "").trim() : text, who };
  };
  const mark = (id) => { const l = people.find((x) => x.id === id); if (!l) return ""; const w = first(l.name); return `@${!l.own && ids.get(w.toLowerCase()) === id ? w : l.name}`; };
  return {
    people,
    /** Skiller merkene fra teksten. */
    parse(item) {
      const r = readRepeat(item.description), u = readSubs(r.text), s = read(item.summary), d = read(u.text);
      return { ...item, raw: item, summary: s.text || item.summary, description: d.text, subs: u.subs, repeat: r.rule, who: [...new Set([...s.who, ...d.who])] };
    },
    read,
    /** Tittel og notat slik de skal lagres. */
    write(title, note, who, hasNote, repeat, subs) {
      const tags = who.map(mark).filter(Boolean).join(" ");
      return hasNote ? { title, note: [note, writeSubs(subs), tags, writeRepeat(repeat)].filter(Boolean).join("\n") } : { title: [title, tags].filter(Boolean).join(" ") };
    },
  };
}
