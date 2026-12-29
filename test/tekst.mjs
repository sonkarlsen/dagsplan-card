// Deling og kutting av tekst, uten nettleser. Hvert tegn teller én.
import { fit } from "../src/fit.js"; import assert from "node:assert";
const w = (s) => s.length, f = (t, r, m) => fit(t, r, m, w).lines.join("|");
const cases = [
  ["Jobb", 8, 2, "Jobb"], ["Ringe forsikringen", 12, 2, "Ringe|forsikringen"], ["Crosstrening", 9, 3, "Cross-|trening"], ["Foreldremøte", 9, 3, "Foreldre-|møte"],
  ["Betale strømregningen", 10, 3, "Betale|strøm-|regningen"], ["Betale strømregningen", 13, 2, "Betale strøm-|regningen"], ["Bestille time til barnehagen", 14, 2, "Bestille time|til barnehagen"],
  ["Bestille time til barnehagen", 14, 1, "Bestille time…"], ["Sette ut papirsøpla", 12, 1, "Sette ut…"], ["Babysvømming", 8, 2, "Baby-|svømming"], ["Babysvømming", 8, 1, "Babysvø…"],
  ["Fast fredagstaco", 9, 3, "Fast|fredags-|taco"], ["EU-kontroll av bilen", 9, 3, "EU-|kontroll|av bilen"], ["", 9, 2, ""], ["Ringe forsikringen", 9, 2, "Ringe|forsikri…"], ["AAAAAAAAAAAAAAAAAAAA", 6, 2, "AAAAA-|AAAAA…"],
  ["Foreldremøte", 5, 4, "Fore-|ldre-|møte"], ["Tannlegetime", 9, 2, "Tannlege-|time"], ["Middag hos farmor", 12, 1, "Middag…"], ["Møte: plan, budsjett", 12, 1, "Møte: plan…"],
];
let bad = 0;
for (const [t, r, m, want] of cases) { const got = f(t, r, m); if (got !== want) { bad++; console.log("AVVIK", JSON.stringify(t), r, m, "→", got, "ventet", want); } }
// Uansett tekst: ingen linje er for bred, aldri flere enn tillatt, aldri bindestrek foran «…», og ingen bokstaver forsvinner når ikke noe er kuttet.
const W = "Bursdagsselskap hos Emil og Sofie,Trafikkskoleundervisning,Fysioterapeut Hansen kl. 9,Å,Ordførerkandidatpresentasjon i kommunestyresalen,Hente pakke på butikken / post,Vaksine 12 mnd,Parkeringsbot!!,https://example.com/veldig/lang/adresse,Sommeravslutning – barnehagen,🎂 Bursdag 🎉 Emil".split(",");
for (const t of W) for (let r = 4; r < 34; r++) for (let m = 1; m < 5; m++) {
  const { lines, cut } = fit(t, r, m, w);
  assert(lines.length <= m, t); for (const l of lines) assert(w(l) <= r, `${t} ${r}: ${l}`); assert(!lines.some((l) => /-…$/.test(l)), lines.join("|"));
  if (!cut) assert.equal(lines.join("").replace(/[\s-]/g, ""), t.replace(/[\s-]/g, ""));
}
console.log(bad ? `${bad} avvik` : "ok tekst"); process.exit(bad ? 1 : 0);
