import { match, profile, config } from "./model.mjs";
import { facets } from "./atlas.mjs";
import { interests as interestList, roles, life, ideas } from "./tr.mjs";
// Bağlantı modları. Romantik mod ikiva-2.0'dır ve değişmez. Diğer modlar romantik modelin
// kopyası değildir: kendi değişkenleri, mekanizmaları ve ağırlıkları vardır.
// Ağırlıklar tasarım hipotezidir; `modes` tek yapılandırma kaynağıdır ve izinli gerçek veriyle
// yeniden ayarlanabilir (BILIM.md protokolü). Ayrıntı MATCHING_ALGORITHM.md "Bağlantı modları".
//
// Mekanizmalar:
//   benzer: iki kişinin aynı yerde durması (1 − |fark| / 4)
//   tamamlayıcı: birinin güçlü olduğu yerde diğerinin eksik kalmaması (ikilinin kapsadığı alan)
//   karşılıklı: iki tarafın da yeterli düzeyde olması gereken koşul (zayıf halka belirler)
//   beklenti: birinin beklentisinin diğerinin beyanıyla karşılanması, iki yönde
export const mechanisms = {
  benzer: "Benzerlik",
  tamamlayici: "Tamamlayıcılık",
  karsilikli: "Karşılıklı koşul",
  beklenti: "Karşılıklı beklenti",
};
export const modes = {
  romantic: {
    label: "Romantik",
    version: config.version,
    blurb:
      "Değerler, ilişki beklentileri, karşılıklı ihtiyaçlar, iletişim ve yaşam tarzı. Keşifteki uyum analiziyle aynı.",
  },
  friend: {
    label: "Arkadaşlık",
    version: "ikiva-arkadas-0.1",
    minimum: 40,
    blurb:
      "Ortak ilgiler, mizah, sosyal ritim, değerler ve sohbet tarzı. Arkadaşlıkta benzerlik romantik ilişkiden daha belirleyici.",
    dims: [
      ["interests", "Ortak ilgi alanları", "benzer", 25],
      ["humor", "Mizah", "benzer", 15],
      ["rhythm", "Sosyal ritim", "benzer", 20],
      ["values", "Değer öncelikleri", "benzer", 15],
      ["aims", "Yaşam amaçları", "benzer", 10],
      ["talk", "Sohbet tarzı", "benzer", 15],
    ],
  },
  mind: {
    label: "Entelektüel",
    version: "ikiva-zihin-0.1",
    minimum: 40,
    blurb:
      "Düşünmekten keyif alma, merak, fikir ayrılığına açıklık ve ortak merak alanları. Kim daha zeki sorusu değil, iyi bir sohbetin koşulları.",
    dims: [
      ["open", "Fikir ayrılığına açıklık", "karsilikli", 25],
      ["nfc", "Düşünme keyfi", "benzer", 15],
      ["curious", "Merak", "benzer", 10],
      ["fields", "Ortak merak alanları", "benzer", 25],
      ["talk", "Sohbet beklentileri", "beklenti", 25],
    ],
  },
  project: {
    label: "Birlikte üretmek",
    version: "ikiva-proje-0.1",
    minimum: 40,
    blurb:
      "Roller birbirini tamamlıyor mu, ayrılabilecek zaman ve tempo uyuşuyor mu, ortak alan var mı.",
    dims: [
      ["roles", "Rol dağılımı", "tamamlayici", 30],
      ["commit", "Zaman ve taahhüt", "benzer", 25],
      ["pace", "Çalışma temposu", "benzer", 15],
      ["risk", "Risk tutumu", "benzer", 10],
      ["direct", "Geri bildirim tarzı", "benzer", 5],
      ["field", "Ortak alan", "benzer", 15],
    ],
  },
};
export const modeIds = Object.keys(modes);
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sim = (x, y) => 1 - Math.abs(x - y) / 4;
// Yalnız iki tarafın da yanıtladığı maddelerde ortalama benzerlik; en az n ortak madde gerekir.
function similar(xs, ys, n) {
  const pairs = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => x && y);
  return pairs.length >= n ? mean(pairs.map(([x, y]) => sim(x, y))) : null;
}
// Ağırlıklı Jaccard (0–4 ölçeğinde): ortak yüksek ilgiler sayılır, ortak ilgisizlik sayılmaz.
function overlap(xs, ys, n, only) {
  const pairs = xs
    .map((x, i) => [x, ys[i], i])
    .filter(([x, y, i]) => x && y && (!only || only.includes(i)));
  if (pairs.length < n) return null;
  const top = pairs.reduce((s, [x, y]) => s + Math.min(x, y) - 1, 0);
  const all = pairs.reduce((s, [x, y]) => s + Math.max(x, y) - 1, 0);
  return all ? top / all : null;
}
function valueSim(a, b) {
  const va = profile(a).centered,
    vb = profile(b).centered;
  if (!va || !vb) return null;
  const cos =
    va.reduce((s, x, i) => s + x * vb[i], 0) /
    (Math.hypot(...va) * Math.hypot(...vb));
  return Math.max(0, Math.min(1, (cos + 1) / 2));
}
const xs = (p, g, ids) => ids.map((i) => p.answers[g + "-" + i]?.x || null);
// Sohbet beklentisi: varsa iki yönlü beklenti-beyan (romantik modeldeki gibi), yoksa davranış benzerliği.
function talk(a, b) {
  const dir = (p, q) => {
    const fits = ideas
      .map((_, i) => [p.answers["3-" + i], q.answers["3-" + i]?.x])
      .filter(([r, x]) => r?.want && x)
      .map(
        ([r, x]) => 1 - Math.max(0, Math.abs(x - r.want) - (r.tol || 0)) / 4,
      );
    return fits.length >= 2 ? mean(fits) : null;
  };
  const [d1, d2] = [dir(a, b), dir(b, a)];
  if (d1 != null && d2 != null) return (2 * d1 * d2) / (d1 + d2 || 1);
  const all = ideas.map((_, i) => i);
  return similar(xs(a, 3, all), xs(b, 3, all), 4);
}
const lists = (arr, max = 3) => arr.slice(0, max).join(", ");
const intellectual = [0, 1, 2, 3, 4, 5, 6, 9, 10];

// A'nın gözünden rapor. B'nin ham cevapları, kişilik, bağlanma, duygu ve ihtiyaç puanları dönmez.
// Ortak ilgiler, ortak amaçlar, roller gibi karşılaştırmalı özetler yalnız iki tarafın onayladığı
// davet karşılaştırmasında kullanılır.
export function compare(a, b, mode = "romantic") {
  const m = modes[mode];
  if (!m) throw Error("bilinmeyen mod");
  if (mode === "romantic") return { mode, ...match(a, b, true) };
  const fa = facets(a),
    fb = facets(b);
  const strengths = [],
    complements = [],
    frictions = [];
  const shared = (arrA, arrB, labels, min = 4) =>
    arrA
      .map((x, i) => (x >= min && arrB[i] >= min ? labels[i] : null))
      .filter(Boolean);
  const intLabels = interestList.map((x) => x[0]);
  const calc = {
    interests: () => overlap(fa.interests, fb.interests, 8),
    fields: () => overlap(fa.interests, fb.interests, 5, intellectual),
    field: () => overlap(fa.interests, fb.interests, 8),
    humor: () => similar(Object.values(fa.humor), Object.values(fb.humor), 4),
    rhythm: () => similar(xs(a, 5, [0, 1, 2, 12]), xs(b, 5, [0, 1, 2, 12]), 2),
    values: () => valueSim(a, b),
    aims: () => similar(fa.aims, fb.aims, 6),
    talk: () => talk(a, b),
    nfc: () => (fa.nfc && fb.nfc ? sim(fa.nfc, fb.nfc) : null),
    curious: () =>
      fa.curious && fb.curious ? sim(fa.curious, fb.curious) : null,
    open: () =>
      fa.open && fb.open ? (Math.min(fa.open, fb.open) - 1) / 4 : null,
    roles: () => {
      const ids = Object.keys(roles);
      if (!ids.every((k) => fa.work[k] && fb.work[k])) return null;
      return mean(ids.map((k) => (Math.max(fa.work[k], fb.work[k]) - 1) / 4));
    },
    commit: () =>
      similar(
        [fa.work.time, fa.work.horizon],
        [fb.work.time, fb.work.horizon],
        2,
      ),
    pace: () =>
      similar([fa.work.plan, fa.work.speed], [fb.work.plan, fb.work.speed], 2),
    risk: () =>
      fa.work.risk && fb.work.risk ? sim(fa.work.risk, fb.work.risk) : null,
    direct: () =>
      fa.work.direct && fb.work.direct
        ? sim(fa.work.direct, fb.work.direct)
        : null,
  };
  let total = 0,
    known = 0,
    sum = 0;
  const dims = m.dims.map(([id, label, mech, weight]) => {
    const v = calc[id]();
    total += weight;
    if (v != null) {
      known += weight;
      sum += weight * v;
    }
    return {
      id,
      label,
      mech,
      weight,
      score: v == null ? null : Math.round(v * 100),
    };
  });
  const coverage = Math.round((known / total) * 100);
  const score = coverage >= m.minimum ? Math.round((sum / known) * 100) : null;

  // Açıklamalar: kurallar sabit, metin tarafların kim olduğunu yalnız gerektiğinde söyler.
  const hi = dims.filter((d) => d.score >= 75).map((d) => d.label);
  if (hi.length) strengths.push("Güçlü örtüşme: " + lists(hi));
  const both = shared(fa.interests, fb.interests, intLabels);
  if (mode !== "project" && both.length)
    strengths.push("İkinizin de tutkuyla ilgilendiği: " + lists(both, 4));
  if (mode === "friend") {
    const aimsBoth = shared(fa.aims, fb.aims, [
      "kendini geliştirmek",
      "derin ilişkiler",
      "topluma katkı",
      "sağlık",
      "maddi rahatlık",
      "tanınmak",
      "imaj",
      "kendi eserini üretmek",
      "özgür bir hayat",
    ]);
    if (aimsBoth.length)
      strengths.push("Ortak yaşam amaçlarınız: " + lists(aimsBoth));
    const hums = Object.keys(fa.humor);
    const humBoth = hums.filter((k) => fa.humor[k] >= 4 && fb.humor[k] >= 4);
    const hl = {
      wit: "zekice",
      absurd: "absürt",
      dark: "kara",
      tease: "iğneleyici",
      warm: "sıcak",
      cope: "dirençli",
    };
    if (humBoth.length)
      strengths.push(
        "Aynı şeylere gülüyorsunuz: " +
          humBoth.map((k) => hl[k] + " mizah").join(", "),
      );
    if (
      ["dark", "tease"].some(
        (k) =>
          fa.humor[k] &&
          fb.humor[k] &&
          Math.abs(fa.humor[k] - fb.humor[k]) >= 3,
      )
    )
      frictions.push(
        "Kara ya da iğneleyici mizaha bakışınız farklı. Bir şakanın nerede kırıcı olduğunu konuşmak işe yarar.",
      );
    [0, 1, 12].forEach((i) => {
      const x = a.answers["5-" + i]?.x,
        y = b.answers["5-" + i]?.x;
      if (x && y && Math.abs(x - y) >= 3)
        frictions.push(life[i] + " konusunda temponuz farklı.");
    });
  }
  if (mode === "friend" || mode === "mind") {
    const one = fa.interests
      .map((x, i) =>
        x &&
        fb.interests[i] &&
        Math.abs(x - fb.interests[i]) >= 2 &&
        Math.max(x, fb.interests[i]) >= 4
          ? intLabels[i]
          : null,
      )
      .filter(Boolean);
    if (one.length)
      complements.push(
        "Birbirinize yeni kapı açabileceğiniz alanlar: " + lists(one, 4),
      );
  }
  if (mode === "mind") {
    if (fa.open >= 3.7 && fb.open >= 3.7)
      strengths.push(
        "İkiniz de fikrinizi sınamaya açıksınız: anlaşmazlık burada verimli olabilir.",
      );
    else if (fa.open && fb.open && Math.min(fa.open, fb.open) <= 2.7)
      frictions.push(
        "Fikir ayrılıklarına yaklaşımınız farklı olabilir. Tartışmanın kazanmak için mi anlamak için mi olduğunu baştan konuşun.",
      );
    if (fa.nfc && fb.nfc && Math.abs(fa.nfc - fb.nfc) >= 1.5)
      frictions.push(
        "Biriniz zor sorularla uğraşmaktan diğerinden çok daha fazla keyif alıyor. Sohbetin derinliğini ortak bir yerde buluşturmak gerekebilir.",
      );
  }
  if (mode === "project") {
    const ids = Object.keys(roles);
    if (ids.every((k) => fa.work[k] && fb.work[k])) {
      const mine = ids
        .filter((k) => fa.work[k] >= 4 && fb.work[k] <= 3)
        .map((k) => roles[k]);
      const theirs = ids
        .filter((k) => fb.work[k] >= 4 && fa.work[k] <= 3)
        .map((k) => roles[k]);
      if (mine.length && theirs.length)
        complements.push(
          "Sen " +
            lists(mine) +
            " tarafında, o " +
            lists(theirs) +
            " tarafında daha güçlü: roller doğal olarak bölünebilir.",
        );
      const gap = ids
        .filter((k) => fa.work[k] <= 2 && fb.work[k] <= 2)
        .map((k) => roles[k]);
      if (gap.length)
        frictions.push(
          "İkinizin de az üstlendiği rol: " +
            lists(gap) +
            ". Bunu kimin yapacağını baştan kararlaştırın.",
        );
      if (
        fa.work.ideas >= 4 &&
        fb.work.ideas >= 4 &&
        fa.work.build <= 3 &&
        fb.work.build <= 3
      )
        frictions.push(
          "İkiniz de fikir tarafındasınız; uygulamayı kim üstlenecek?",
        );
    }
    for (const [k, t] of [
      ["time", "Haftalık ayırabileceğiniz zaman"],
      ["horizon", "Projenin süresine dair beklentiniz"],
      ["plan", "Plan yapma alışkanlığınız"],
    ])
      if (fa.work[k] && fb.work[k] && Math.abs(fa.work[k] - fb.work[k]) >= 2)
        frictions.push(t + " farklı. Başlamadan netleştirin.");
    const both = shared(fa.interests, fb.interests, intLabels);
    if (both.length) strengths.push("Ortak alanlarınız: " + lists(both, 4));
  }
  const unknown = dims.filter((d) => d.score == null).map((d) => d.label);
  return {
    mode,
    version: m.version,
    coverage,
    score,
    dims,
    strengths,
    complements,
    frictions,
    unknown,
  };
}
