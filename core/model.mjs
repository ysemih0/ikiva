import { big, mini, values, sections, group } from "./tr.mjs";
import { N_ } from "./i18n/index.mjs";
// Single source of the matching model. MATCHING_ALGORITHM.md explains every constant.
// tr-2: katalog 7–13. gruplarla genişledi; 0–6. grupların madde kimlikleri ve metni aynı.
export const config = {
  version: "ikiva-2.0",
  instrument: "tr-2",
  prior: [0, 1, 3, 0],
  minimum: 30,
};
const range = (g, list) =>
  (list ?? sections[g].map((_, i) => i)).map((i) => g + "-" + i);
// Each category is one mechanism. Weights are design hypotheses, not estimated effects.
// Personality (group 0) and attachment (group 6) carry no weight: see BILIM.md.
export const categories = [
  { id: "values", label: N_("Temel değerler"), weight: 15, keys: range(1) },
  { id: "goals", label: N_("İlişki beklentileri"), weight: 25, keys: range(2) },
  {
    id: "needs",
    label: N_("Karşılıklı ihtiyaçlar"),
    weight: 20,
    keys: range(4, [1, 2, 4, 5, 8, 9, 10, 11]),
  },
  {
    id: "talk",
    label: N_("İletişim"),
    weight: 10,
    keys: range(4, [0, 3, 6, 7]),
  },
  { id: "mind", label: N_("Entelektüel paylaşım"), weight: 15, keys: range(3) },
  { id: "life", label: N_("Yaşam tarzı"), weight: 15, keys: range(5) },
];
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const harmonic = (x, y) => (x + y ? (2 * x * y) / (x + y) : 0);
const round = Math.round;
export const age = (birth, date = new Date()) => {
  let today = date.toISOString().slice(0, 10);
  return (
    +today.slice(0, 4) -
    +birth.slice(0, 4) -
    (today.slice(5) < birth.slice(5) ? 1 : 0)
  );
};
export const norm = (x) => x.trim().toLocaleLowerCase("tr-TR").normalize("NFC");
const keyed = (a, i) => {
  let x = a["0-" + i]?.x;
  return x ? (big[i].reverse ? 6 - x : x) : null;
};
export function profile(p) {
  let a = p.answers;
  const scale = (xs, n) =>
    xs.filter(Boolean).length < n
      ? null
      : Math.round(mean(xs.filter(Boolean)) * 10) / 10;
  // The 50-item IPIP score when a domain is complete, otherwise the Mini-IPIP short form.
  // A partial set of other items is never averaged into a score.
  let forms = [];
  let scores = Array.from({ length: 5 }, (_, t) => {
    let all = big.flatMap((b, i) => (b.t === t ? [keyed(a, i)] : []));
    if (all.every(Boolean)) return (forms[t] = 50), scale(all, 10);
    let short = mini[t].map((i) => keyed(a, i));
    if (short.every(Boolean)) return (forms[t] = 20), scale(short, 4);
    return (forms[t] = null), null;
  });
  let v = values.map((_, i) => a["1-" + i]?.x);
  let centered =
    v.every(Boolean) && new Set(v).size > 1 ? v.map((x) => x - mean(v)) : null;
  let attach = [0, 1].map((j) =>
    scale(
      [0, 2, 4].map((i) => a["6-" + (i + j)]?.x),
      3,
    ),
  );
  let flat = big.every(
    (_, i) => a["0-" + i]?.x && a["0-" + i]?.x === a["0-0"].x,
  );
  return { scores, forms, centered, attach, flat };
}
// The three most important values relative to the person's own mean.
export const top = (centered, n = 3) =>
  centered
    ? centered
        .map((x, i) => [x, i])
        .filter(([x]) => x > 0)
        .sort((a, b) => b[0] - a[0])
        .slice(0, n)
        .map(([, i]) => i)
    : [];
const fitOf = (g, r, x) =>
  !x
    ? null
    : g === 2
      ? Number(r.want === x)
      : 1 - Math.max(0, Math.abs(x - r.want) - (r.tol || 0)) / 4;
// Result for viewer a. Item notes list only a's own expectations, never b's raw answers.
export function match(a, b, invite = false) {
  let dirs = [0, 0],
    coverage = 0,
    parts = [],
    notes = [],
    blocked = false;
  const va = profile(a).centered,
    vb = profile(b).centered;
  // Hard conditions are checked in both directions before any scoring.
  for (let [p, q] of [
    [a, b],
    [b, a],
  ]) {
    if (!invite && p.seek.length && !p.seek.includes(q.gender)) blocked = true;
    for (let [key, r] of Object.entries(p.answers))
      if (r.w === 3 && r.want && group(key) !== 1)
        if (fitOf(group(key), r, q.answers[key]?.x) !== 1) blocked = true;
  }
  for (const c of categories) {
    let scores = [0, 0],
      mass = [0, 0],
      asked = [0, 0],
      count = [0, 0];
    for (let d = 0; d < 2; d++) {
      let [p, q] = d ? [b, a] : [a, b];
      const add = (w, fit, note) => {
        if (!w || w === 3) return;
        let k = config.prior[w];
        asked[d] += k;
        if (fit == null) return;
        mass[d] += k;
        scores[d] += k * fit;
        count[d]++;
        if (!d && note) notes.push({ ...note, cat: c.id, fit, w });
      };
      if (c.id === "values" && va && vb) {
        let cos =
          va.reduce((s, x, i) => s + x * vb[i], 0) /
          (Math.hypot(...va) * Math.hypot(...vb));
        add(1, Math.max(0, Math.min(1, (cos + 1) / 2)));
        count[d] = 10;
      }
      if (c.id === "goals" && !invite) {
        let y = age(q.birth);
        if (p.ageWeight < 3)
          add(
            p.ageWeight,
            1 - Math.min(1, Math.max(0, p.min - y, y - p.max) / 10),
            { key: "age" },
          );
        else if (y < p.min || y > p.max) blocked = true;
        if (p.cityWeight < 3)
          add(
            p.cityWeight,
            q.city && p.city ? Number(norm(q.city) === norm(p.city)) : null,
            { key: "city" },
          );
        else if (!q.city || !p.city || norm(q.city) !== norm(p.city))
          blocked = true;
      }
      if (c.id !== "values")
        for (const key of c.keys) {
          let r = p.answers[key];
          if (!r?.want) continue;
          add(r.w, fitOf(group(key), r, q.answers[key]?.x), { key });
        }
    }
    let n = c.id === "values" ? 10 : c.keys.length;
    let quality = Math.min(
      ...mass.map((x, i) =>
        x ? (x / asked[i]) * Math.min(1, count[i] / Math.min(4, n)) : 0,
      ),
    );
    let effective = c.weight * quality;
    coverage += effective;
    let s = scores.map((x, i) => (mass[i] ? (x / mass[i]) * 100 : 0));
    s.forEach((x, i) => (dirs[i] += effective * x));
    const own = c.keys.some((k) => a.answers[k]?.x || a.answers[k]?.want);
    parts.push({
      id: c.id,
      label: c.label,
      score: effective ? round(harmonic(...s)) : null,
      // Each side's view: how well the other meets a's expectations, and the reverse.
      sides: effective ? s.map(round) : null,
      weight: round(effective * 10) / 10,
      own,
    });
  }
  if (blocked && !invite) return null;
  let sufficient = coverage >= config.minimum;
  let raw = dirs.map((x) => (coverage ? x / coverage : 0));
  const ta = top(va),
    tb = top(vb);
  return {
    version: config.version,
    coverage: round(coverage),
    score: sufficient ? round(harmonic(...raw)) : null,
    directions: sufficient ? raw.map(round) : null,
    parts,
    notes,
    shared: ta.filter((i) => tb.includes(i)),
    conflict: blocked,
  };
}
