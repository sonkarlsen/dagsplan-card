// Deloppgaver: sjekklisten i notatet, sammen med person og gjentakelse.
import { clearSubs, readSubs, tickSub, writeSubs } from "../src/subs.js"; import { tagger } from "../src/assign.js"; import assert from "node:assert";
const note = "Husk mopp\n- [ ] Bad\n- [x] Gang\n* [X] Stue [ny]\n@Jonas\n🔁 every 2 weeks";
assert.deepEqual(readSubs(note).subs, [{ t: "Bad", done: false }, { t: "Gang", done: true }, { t: "Stue [ny]", done: true }]);
assert.equal(readSubs(note).text, "Husk mopp\n@Jonas\n🔁 every 2 weeks");
assert.equal(tickSub(note, 0, true), note.replace("[ ] Bad", "[x] Bad")); assert.equal(tickSub(note, 2, false), note.replace("[X]", "[ ]"));
assert.deepEqual(readSubs(clearSubs(note)).subs.map((s) => s.done), [false, false, false]); assert.match(clearSubs(note), /Stue \[ny\]\n@Jonas\n🔁 every 2 weeks$/);
for (const s of ["", "- punkt", "[ ] uten strek", "- [ ]", "- [ ]   ", "a - [ ] b"]) assert.deepEqual(readSubs(s), { text: s, subs: [] });
const g = tagger([{ id: "0", name: "Jonas Berg" }]), i = g.parse({ summary: "Vaske huset", description: note });
assert.deepEqual([i.description, i.who, i.repeat, i.subs.length], ["Husk mopp", ["0"], { n: 2, unit: "week" }, 3]);
assert.equal(g.write(i.summary, i.description, i.who, true, i.repeat, i.subs).note, "Husk mopp\n- [ ] Bad\n- [x] Gang\n- [x] Stue [ny]\n@Jonas\n🔁 every 2 weeks");
assert.deepEqual(g.parse({ summary: "x", description: "- [ ] Spør @jonas" }).who, []); // navnet i et punkt flytter ikke hele oppgaven
assert.equal(writeSubs([{ t: " ", done: false }, { t: " A ", done: true }]), "- [x] A");
assert.deepEqual(g.parse({ summary: "x" }).subs, []);
console.log("ok deloppgaver");
