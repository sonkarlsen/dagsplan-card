// Gjentakende oppgaver: regelen i notatet, og neste frist.
import { anchored, dueField, nextDue, readRepeat, writeRepeat } from "../src/repeat.js"; import { tagger } from "../src/assign.js"; import assert from "node:assert";
const on = (s) => new Date(`${s}T12:00:00`), W2 = { n: 2, unit: "week" }, next = (due, r, now) => nextDue(due, r, on(now));
// Annenhver torsdag: gjort i tide, for tidlig, for sent, og etter at runder er hoppet over.
assert.equal(next("2027-01-07", W2, "2027-01-07"), "2027-01-21");
assert.equal(next("2027-01-07", W2, "2027-01-04"), "2027-01-21");
assert.equal(next("2027-01-07", W2, "2027-01-12"), "2027-01-21");
assert.equal(next("2027-01-07", W2, "2027-01-20"), "2027-01-21");
assert.equal(next("2027-01-07", W2, "2027-01-21"), "2027-02-04");
assert.equal(next("2027-01-14", W2, "2027-03-02"), "2027-03-11");
// To lister som går annenhver uke møtes aldri, og er alltid torsdager, også over sommertid og nyttår.
let a = "2027-01-07", b = "2027-01-14"; const seen = new Set();
for (let i = 0; i < 60; i++) { for (const d of [a, b]) { assert.equal(on(d).getDay(), 4); assert(!seen.has(d)); seen.add(d); } a = next(a, W2, a); b = next(b, W2, b); }
assert.equal(seen.size, 120); { const s = [...seen].sort(); s.slice(1).forEach((d, i) => assert.equal(Math.round((on(d) - on(s[i])) / 864e5), 7)); }
// Måneder og år husker dagen.
const M = anchored({ n: 1, unit: "month" }, on("2027-01-31")); assert.deepEqual(M, { n: 1, unit: "month", day: 31 });
assert.equal(next("2027-01-31", M, "2027-01-31"), "2027-02-28"); assert.equal(next("2027-02-28", M, "2027-02-28"), "2027-03-31");
assert.equal(next("2028-02-29", anchored({ n: 1, unit: "year" }, on("2028-02-29")), "2028-02-29"), "2029-02-28");
assert.equal(next("2027-12-15", { n: 1, unit: "month" }, "2027-12-15"), "2028-01-15");
assert.equal(next("2027-01-01", { n: 1, unit: "day" }, "2027-01-09"), "2027-01-10");
// Med klokkeslett teller klokken.
assert.equal(next("2027-01-07T18:00:00", { n: 1, unit: "day" }, "2027-01-08"), "2027-01-08 18:00:00");
assert.equal(next("2027-03-25T18:00:00", { n: 1, unit: "week" }, "2027-03-25"), "2027-04-01 18:00:00");
assert.deepEqual(dueField("2027-01-07"), { due_date: "2027-01-07" }); assert.deepEqual(dueField("2027-01-07T18:00:00"), { due_datetime: "2027-01-07 18:00:00" }); assert.deepEqual(dueField("2027-01-07 18:00:00"), { due_datetime: "2027-01-07 18:00:00" });
// Notatet.
for (const r of [W2, M, { n: 1, unit: "day" }, { n: 3, unit: "month" }]) assert.deepEqual(readRepeat(`Husk kroker\n${writeRepeat(r)}`), { text: "Husk kroker", rule: r });
assert.equal(writeRepeat(W2), "🔁 every 2 weeks");
assert.deepEqual(readRepeat("En\n🔁 Every week\nTo"), { text: "En\n\nTo", rule: { n: 1, unit: "week" } });
for (const s of ["", undefined, "every 2 weeks", "Lese 🔁 every week boka", "🔁 every 0 weeks"]) assert.equal(readRepeat(s).rule, null);
const g = tagger([{ id: "0", name: "Jonas" }]), w = g.write("Vaske bad", "Husk gulvet", ["0"], true, W2);
assert.equal(w.note, "Husk gulvet\n@Jonas\n🔁 every 2 weeks");
const q = g.parse({ summary: "Vaske bad", description: w.note }); assert.deepEqual([q.description, q.who, q.repeat], ["Husk gulvet", ["0"], W2]);
console.log("ok gjentas");
