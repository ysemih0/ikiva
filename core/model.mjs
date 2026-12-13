import { big, values, sections, names } from "./tr.mjs";
export const config = {
  version: "ikiva-1.0",
  instrument: "tr-1",
  weights: [0, 15, 25, 20, 25, 15, 0],
  prior: [0, 1, 3, 0],
  minimum: 30,
};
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
export function profile(p) {
  let a = p.answers;
  const scale = (items, n) => {
    let xs = items.filter(Boolean);
    return xs.length < n ? null : Math.round(mean(xs) * 10) / 10;
  };
  let scores = Array.from({ length: 5 }, (_, t) =>
    scale(
      big.map(({ reverse, t: k }, i) => {
        let x = a["0-" + i]?.x;
        return k === t && x ? (reverse ? 6 - x : x) : null;
      }),
      10,
    ),
  );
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
  return { scores, centered, attach, flat };
}
export function match(a, b, invite = false) {
  let dirs = [0, 0],
    coverage = 0,
    parts = [],
    blocked = false;
  const va = profile(a).centered,
    vb = profile(b).centered;
  for (let g = 1; g <= 5; g++) {
    let scores = [0, 0],
      mass = [0, 0],
      asked = [0, 0],
      count = [0, 0];
    for (let d = 0; d < 2; d++) {
      let [p, q] = d ? [b, a] : [a, b];
      function add(w, fit) {
        if (w === 3) {
          if (fit !== 1) blocked = true;
          return;
        }
        if (!w) return;
        let k = config.prior[w];
        asked[d] += k;
        if (fit == null) return;
        mass[d] += k;
        scores[d] += k * fit;
        count[d]++;
      }
      if (g === 1 && va && vb) {
        let cos =
          va.reduce((s, x, i) => s + x * vb[i], 0) /
          (Math.hypot(...va) * Math.hypot(...vb));
        add(1, Math.max(0, Math.min(1, (cos + 1) / 2)));
        count[d] = 10;
      }
      if (g === 2 && !invite) {
        if (p.seek.length && !p.seek.includes(q.gender)) blocked = true;
        let y = age(q.birth);
        add(
          p.ageWeight,
          1 - Math.min(1, Math.max(0, p.min - y, y - p.max) / 10),
        );
        add(
          p.cityWeight,
          q.city && p.city ? Number(norm(q.city) === norm(p.city)) : null,
        );
      }
      if (g > 1)
        sections[g].forEach((_, i) => {
          let key = g + "-" + i,
            r = p.answers[key],
            x = q.answers[key]?.x;
          if (!r?.want) return;
          add(
            r.w,
            !x
              ? null
              : g === 2
                ? Number(r.want === x)
                : 1 - Math.max(0, Math.abs(x - r.want) - (r.tol || 0)) / 4,
          );
        });
    }
    let weight = config.weights[g];
    let quality = Math.min(
      ...mass.map((x, i) =>
        x
          ? (x / asked[i]) *
            Math.min(1, count[i] / Math.min(4, sections[g].length))
          : 0,
      ),
    );
    let effective = weight * quality;
    coverage += effective;
    let s = scores.map((x, i) => (mass[i] ? (x / mass[i]) * 100 : 0));
    s.forEach((x, i) => (dirs[i] += effective * x));
    parts.push({
      label: names[g],
      score: effective ? round(harmonic(...s)) : null,
      weight: round(effective * 10) / 10,
    });
  }
  if (blocked && !invite) return null;
  let sufficient = coverage >= config.minimum;
  let raw = dirs.map((x) => (coverage ? x / coverage : 0));
  return {
    version: config.version,
    coverage: round(coverage),
    score: sufficient ? round(harmonic(...raw)) : null,
    directions: sufficient ? raw.map(round) : null,
    parts,
    conflict: blocked,
  };
}
