// Hvem en oppgave gjelder, lest fra og skrevet til @navn.
import { tagger } from "../src/assign.js"; import assert from "node:assert";
const lanes = [{ id: "0", name: "Jonas Berg", personName: "Jonas Berg" }, { id: "1", name: "Mamma", own: true, personName: "Ida" }, { id: "2", name: "Felles", always: true }, { id: "3", name: "Lille Emil", own: true }];
const g = tagger(lanes), p = (s, d) => { const r = g.parse({ summary: s, description: d }); return [r.summary, r.description, r.who.join()]; };
assert.deepEqual(p("Vaske @jonas gulv"), ["Vaske gulv", "", "0"]);
assert.deepEqual(p("Send til a@ida.no"), ["Send til a@ida.no", "", ""]);
assert.deepEqual(p("X", "Notat\n@Ida @lille emil"), ["X", "Notat", "1,3"]);
assert.deepEqual(p("@Mamma"), ["@Mamma", "", "1"]);
assert.deepEqual(p("Møte @jonasens hus"), ["Møte @jonasens hus", "", ""]);
assert.deepEqual(p("Kjøpe @felles"), ["Kjøpe @felles", "", ""]);
assert.deepEqual(g.write("A", "", ["0", "1"], false), { title: "A @Jonas @Mamma" });
assert.deepEqual(g.write("A", "n", ["3"], true), { title: "A", note: "n\n@Lille Emil" });
const h = tagger([{ id: "0", name: "Emil Berg" }, { id: "1", name: "Emil Dal" }]);
assert.equal(h.read("x @emil").who.length, 0);
assert.equal(h.write("x", "", ["1"], false).title, "x @Emil Dal");
assert.equal(tagger([]).parse({ summary: "hei @x" }).summary, "hei @x");
console.log("ok merker");
