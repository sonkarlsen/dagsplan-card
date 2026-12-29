// Passer tekst inn i smale felt. Nettleserne deler norske ord ulikt, og setter gjerne «…» rett etter
// en bindestrek. Her deles bare ord som ikke får plass alene på en linje, helst der ordet er satt sammen.
const TAILS = ("trening svømming regning møte handel kveld middag lunsj frokost besøk selskap feiring øvelse øving kamp turnering kurs klasse time henting levering "
  + "kontroll vakt skift reise ferie fest jobb arbeid plan avtale sjekk bestilling betaling forsikring søppel søpla papir avfall vedlikehold service klubb gruppe konsert "
  + "forestilling samtale intervju undersøkelse behandling terapeut terapi vaksine kontor butikk senter spill film musikk korps trener start slutt frist oppstart skole hage hjem "
  + "taco dag tur bading vask rydding lege tannlege barnehage foreldre bursdag dugnad seminar utvalg styre lag rom bil hus pakke bok fødsel utstyr klær mat").split(" ");
const TAIL = new RegExp(`(?:${TAILS.sort((a, b) => b.length - a.length).join("|")})(?:en|n|et|t|a|er|r|ene|ne|s)?$`, "i");
const VOWEL = /[aeiouyæøåäöéèü]/i, TOGETHER = /^(sj|kj|gj|tj|ch|sh|th|ph|sk|st|qu)$/i;
// Småord som ikke bør bli hengende alene foran «…».
const LOOSE = /^(til|i|på|og|med|av|for|hos|om|ved|fra|the|to|at|of|and|a|an|in|on|with|&|–|-|\+)$/i;

/** Steder et ord kan deles, de beste først. */
function points(word) {
  const good = [], ok = [];
  for (let i = 3; i <= word.length - 3; i++) {
    if (/[-/–]/.test(word[i - 1])) { good.push(i); continue; }
    const tail = word.slice(i).match(TAIL);
    if (tail && tail.index === 0 && VOWEL.test(word.slice(0, i))) good.push(i);
    // Ellers foran en konsonant som følges av en vokal, som i «for-sik-ring».
    else if (!VOWEL.test(word[i]) && VOWEL.test(word[i + 1] || "") && VOWEL.test(word.slice(0, i)) && /\p{L}/u.test(word[i]) && !TOGETHER.test(word[i - 1] + word[i])) ok.push(i);
  }
  return { good, ok };
}

/** Så mye av ordet som får plass, med bindestrek, eller null. */
function split(word, room, width, need = 0) {
  const { good, ok } = points(word), dash = (i) => (/[-/–]/.test(word[i - 1]) ? "" : "-");
  const best = (list) => { for (let n = list.length - 1; n >= 0; n--) { const i = list[n]; if (i >= need && width(word.slice(0, i) + dash(i)) <= room) return i; } };
  const g = best(good), o = best(ok), at = g !== undefined && (o === undefined || g >= 4 || !dash(g)) ? g : o;
  return at === undefined ? null : [word.slice(0, at) + dash(at), word.slice(at)];
}
const chop = (word, room, width) => { let n = word.length; while (n > 1 && width(word.slice(0, n)) > room) n--; return n; };

/** Én linje med «…» til slutt, helst etter et helt ord. */
function ending(text, room, width) {
  const words = text.split(" ");
  let n = words.length;
  while (n > 0 && width(`${words.slice(0, n).join(" ")}…`) > room) n--;
  while (n > 1 && LOOSE.test(words[n - 1])) n--;
  const whole = words.slice(0, n).join(" ").replace(/[\s,.;:–-]+$/, "");
  if (whole && width(whole) >= room * 0.45) return `${whole}…`;
  // Ordet får ikke plass, men litt av det sier mer enn ingenting.
  const k = chop(text, room - width("…"), width), part = text.slice(0, k).replace(/[\s,.;:–-]+$/, "");
  const last = part.split(" ").pop();
  return whole && last.length < 3 ? `${whole}…` : `${part}…`;
}

/**
 * Deler teksten i høyst `max` linjer som får plass i `room` piksler.
 * `width` måler en tekst. Svaret er linjene, om noe ble kuttet, og om et ord måtte deles på et tilfeldig sted (`hard`).
 */
export function fit(text, room, max, width) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean), lines = [];
  if (!words.length) return { lines: [""], cut: false };
  let cur = "", i = 0, hard = false;
  const starts = []; // resten av teksten fra hver linje, så siste linje kan kuttes pent
  const push = (l) => { lines.push(l); cur = ""; };
  let rest = words.slice();
  const mark = () => starts.push(rest.join(" "));
  mark();
  while (rest.length) {
    if (++i > 200) break;
    const w = rest[0], both = cur ? `${cur} ${w}` : w;
    if (width(both) <= room) { cur = both; rest.shift(); continue; }
    if (width(w) > room) {
      // For langt for en egen linje: bruk plassen som er igjen på denne, ellers begynn på en ny.
      const left = cur ? room - width(`${cur} `) : room, parts = split(w, left, width, cur ? 4 : 3);
      if (parts) { rest[0] = parts[1]; push(cur ? `${cur} ${parts[0]}` : parts[0]); mark(); continue; }
      if (!cur) {
        let k = Math.max(1, chop(w, room, width));
        if (k > 4 && k < w.length && w.length - k < 3) k = w.length - 3; // ikke én bokstav alene til slutt
        hard = true;
        // Bindestrek når det er et vanlig ord, så ingen tror at det er to.
        if (k > 3 && k < w.length && /^\p{L}+$/u.test(w)) {
          while (k > 3 && width(`${w.slice(0, k)}-`) > room) k--;
          if (width(`${w.slice(0, k)}-`) <= room) { rest[0] = w.slice(k); push(`${w.slice(0, k)}-`); mark(); continue; }
        } rest[0] = w.slice(k); if (!rest[0]) rest.shift(); push(w.slice(0, k)); mark(); continue;
      }
    }
    push(cur); mark();
  }
  if (cur) lines.push(cur);
  if (lines.length <= max) return { lines, cut: false, hard };
  const out = lines.slice(0, max - 1);
  // Linjen før kan være delt midt i et ord. Da hører resten av ordet til den siste.
  return { lines: [...out, ending(starts[max - 1], room, width)], cut: true, hard };
}

/** Måler tekst slik den tegnes. Husker svarene, siden de samme ordene går igjen. */
export function ruler(family) {
  const ctx = document.createElement("canvas").getContext("2d"), seen = new Map();
  return (font) => {
    const f = `${font} ${family}`;
    if (!seen.has(f)) seen.set(f, new Map());
    const m = seen.get(f);
    return (text) => {
      let w = m.get(text);
      if (w === undefined) { ctx.font = f; w = ctx.measureText(text).width; if (m.size > 4000) m.clear(); m.set(text, w); }
      return w;
    };
  };
}
