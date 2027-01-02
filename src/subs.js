// Home Assistant har ikke deloppgaver. Kortet skriver dem som en sjekkliste i notatet, «- [ ] Bad» og
// «- [x] Gang», slik andre apper også gjør. De kan skrives for hånd, og leses i alle apper.
const LINE = /^[ \t]*[-*+][ \t]+\[([ xX])\][ \t]+(\S.*?)[ \t]*$/;

/** Skiller deloppgavene fra resten av notatet. */
export function readSubs(note) {
  const subs = [], rest = [];
  for (const line of (note || "").split("\n")) { const m = line.match(LINE); if (m) subs.push({ t: m[2], done: m[1] !== " " }); else rest.push(line); }
  return subs.length ? { text: rest.join("\n").replace(/\n{3,}/g, "\n\n").trim(), subs } : { text: note || "", subs };
}
export const writeSubs = (subs) => (subs || []).filter((s) => s.t.trim()).map((s) => `- [${s.done ? "x" : " "}] ${s.t.trim()}`).join("\n");
/** Krysser av eller på nummer n, og lar resten av notatet stå urørt. */
export function tickSub(note, n, done) {
  let i = -1;
  return (note || "").split("\n").map((line) => (LINE.test(line) && ++i === n ? line.replace(/\[[ xX]\]/, done ? "[x]" : "[ ]") : line)).join("\n");
}
/** Alle på nytt, til neste gang oppgaven skal gjøres. */
export const clearSubs = (note) => (note || "").split("\n").map((line) => (LINE.test(line) ? line.replace(/\[[xX]\]/, "[ ]") : line)).join("\n");
