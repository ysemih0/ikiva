import test from "node:test";
import assert from "node:assert/strict";
import { match, profile, age } from "../core/model.mjs";
import { big, blank, sections } from "../core/tr.mjs";
const person = () => structuredClone({ ...blank, birth: "1999-01-01" });
test("IPIP 24 ters, tam puan, eksik", () => {
  let a = person();
  assert.equal(big.filter((b) => b.reverse).length, 24);
  big.forEach((b, i) => (a.answers["0-" + i] = { x: b.reverse ? 1 : 5 }));
  assert.deepEqual(profile(a).scores, [5, 5, 5, 5, 5]);
  delete a.answers["0-0"];
  assert.equal(profile(a).scores[0], null);
});
test("yaş sınırı ve karşılıklı koşullar", () => {
  assert.equal(age("2008-12-14", new Date("2026-12-13")), 17);
  let a = person(),
    b = person();
  assert.equal(match(a, b).score, null);
  a.min = 50;
  assert.equal(match(b, a), null);
  a.ageWeight = 1;
  assert.ok(match(b, a));
  a.answers["2-1"] = { want: 1, w: 3 };
  assert.equal(match(a, b), null);
  b.answers["2-1"] = { x: 1 };
  assert.ok(match(b, a));
});
test("500 sentetik çift, simetri ve aralık", () => {
  let seed = 17,
    r = () => 1 + ((seed = (seed * 16807) % 2147483647) % 5);
  for (let i = 0; i < 500; i++) {
    let a = person(),
      b = person();
    for (let p of [a, b])
      for (let g of [1, 3, 4, 5])
        sections[g].forEach((_, k) => {
          if (r() > 1)
            p.answers[g + "-" + k] = {
              x: r(),
              want: r(),
              tol: r() % 3,
              w: r() % 3,
            };
        });
    let x = match(a, b),
      y = match(b, a);
    assert.equal(x.score, y.score);
    assert.deepEqual(x.directions, y.directions?.reverse() ?? null);
    for (let n of [x.score, x.coverage, ...x.parts.map((t) => t.score)])
      assert.ok(n == null || (n >= 0 && n <= 100));
  }
});
import { benchmark, partition, quota } from "../core/evaluation.mjs";
test("tek yön, tolerans, koşul, sıfır varyans", () => {
  let a = person(),
    b = person();
  for (let i = 0; i < 10; i++) a.answers["1-" + i] = { x: 5 };
  assert.equal(profile(a).centered, null);
  for (let g of [3, 4])
    for (let i = 0; i < 4; i++) {
      a.answers[g + "-" + i] = { x: 1, w: 2, want: 5 };
      b.answers[g + "-" + i] = { x: 5, w: 2, want: 5 };
    }
  let r = match(a, b);
  assert.deepEqual(r.directions, [100, 0]);
  assert.equal(r.score, 0);
  for (let x of Object.values(b.answers)) x.tol = 2;
  assert.equal(match(a, b).score, 67);
  b.answers["3-1"].w = 3;
  assert.equal(match(a, b), null);
  assert.equal(match(a, b, true).conflict, true);
});
test("demografi, aday karşılaştırma, sızıntı ve kota", () => {
  let a = person(),
    b = person(),
    c = person();
  a.cityWeight = 3;
  a.city = "İZMİT";
  b.city = "İzmit";
  c.city = "Bursa";
  assert.ok(match(b, a));
  assert.equal(match(c, a), null);
  a.seek = [1];
  b.gender = 0;
  assert.equal(match(a, b), null);
  b.gender = 1;
  let runs = benchmark(a, [
    { id: 1, p: b },
    { id: 2, p: c },
  ]);
  for (let ids of Object.values(runs)) assert.deepEqual(ids, [1]);
  let sets = partition(
    [
      { actor: 1, peer: 2 },
      { actor: 2, peer: 3 },
      { actor: 3, peer: 4 },
    ],
    new Set([3, 4]),
  );
  assert.equal(sets.test.length, 1);
  assert.equal(sets.excluded.length, 1);
  assert.equal(sets.train.length, 1);
  assert.deepEqual(
    [0, 70, 85, 95, 100].map((n) => quota(n, 100)),
    ["normal", "watch", "reduce", "critical", "stop"],
  );
});
import { mini } from "../core/tr.mjs";
import { categories, top } from "../core/model.mjs";
test("Mini-IPIP kısa form, tam form önceliği", () => {
  let a = person();
  for (const t of mini) for (const i of t) a.answers["0-" + i] = { x: 4 };
  let r = profile(a);
  // Reverse items answered 4 score 2, keyed items 4: two of each per domain except Intellect (one +, three −).
  assert.deepEqual(r.forms, [20, 20, 20, 20, 20]);
  assert.deepEqual(r.scores, [3, 3, 3, 3, 2.5]);
  big.forEach((b, i) => (a.answers["0-" + i] = { x: b.reverse ? 1 : 5 }));
  assert.deepEqual(profile(a).forms, [50, 50, 50, 50, 50]);
  assert.equal(
    mini.flat().length,
    new Set(mini.flat()).size,
    "Mini-IPIP maddeleri tekrar etmez",
  );
});
test("kategori ağırlıkları, kişilik etkisizliği ve açıklama gizliliği", () => {
  assert.equal(
    categories.reduce((s, c) => s + c.weight, 0),
    100,
  );
  let a = person(),
    b = person();
  for (let i = 0; i < 4; i++) {
    a.answers["4-" + [1, 2, 4, 5][i]] = { x: 4, want: 4, w: 2 };
    b.answers["4-" + [1, 2, 4, 5][i]] = { x: 4, want: 1, w: 1 };
  }
  b.answers["2-0"] = { x: 1, want: 2, w: 1 };
  let r = match(a, b);
  // Notes describe only the viewer's own expectations.
  assert.ok(
    r.notes.every((n) => a.answers[n.key] || ["age", "city"].includes(n.key)),
  );
  assert.ok(!r.notes.some((n) => n.key === "2-0"));
  const needs = r.parts.find((x) => x.id === "needs");
  assert.deepEqual(needs.sides, [100, 25]);
  assert.equal(r.parts.find((x) => x.id === "goals").own, false);
  // Personality answers never change the result.
  const before = JSON.stringify(match(a, b));
  big.forEach((_, i) => (b.answers["0-" + i] = { x: 1 }));
  assert.equal(JSON.stringify(match(a, b)), before);
});
test("ortak değer öncelikleri ve kesin şehir", () => {
  let a = person(),
    b = person();
  [5, 4, 1, 1, 1, 1, 1, 1, 3, 2].forEach((x, i) => {
    a.answers["1-" + i] = { x };
    b.answers["1-" + i] = { x: i === 1 ? 1 : x };
  });
  assert.deepEqual(match(a, b).shared.sort(), [0, 8]);
  a.cityWeight = 3;
  a.city = "Ankara";
  assert.equal(match(a, b), null);
});
test("IPIP ve Mini-IPIP anahtarları yayımlanmış anahtarla aynı", () => {
  // ipip.ori.org/newBigFive5broadKey.htm: alan başına + madde sayısı (IV duygusal denge yönünde).
  assert.deepEqual(
    [0, 1, 2, 3, 4].map(
      (t) => big.filter((b) => b.t === t && !b.reverse).length,
    ),
    [5, 6, 6, 2, 7],
  );
  // ipip.ori.org/MiniIPIPKey.htm: E ++−−, A ++−−, C ++−−, duygusal denge −−++, zihin +−−−.
  assert.deepEqual(
    mini.map((t) => t.map((i) => (big[i].reverse ? "-" : "+")).join("")),
    ["++--", "++--", "++--", "--++", "+---"],
  );
  assert.deepEqual(
    mini.map((t) => [...new Set(t.map((i) => big[i].t))]),
    [[0], [1], [2], [3], [4]],
  );
});
test("değer öncelikleri kişi içi merkezleme", () => {
  let a = person();
  [5, 5, 3, 3, 3, 3, 1, 1, 4, 2].forEach(
    (x, i) => (a.answers["1-" + i] = { x }),
  );
  const c = profile(a).centered;
  assert.equal(Math.round(c.reduce((s, x) => s + x, 0) * 1e9), 0);
  assert.deepEqual(top(c), [0, 1, 8]);
  // Aynı sıralama, farklı genel yükseklik: benzerlik 1 (sadece göreli öncelik sayılır).
  let b = person(),
    d = person();
  [4, 4, 2, 2, 2, 2, 1, 1, 3, 2].forEach((x, i) => {
    b.answers["1-" + i] = { x };
    d.answers["1-" + i] = { x: x + 1 };
  });
  a = b;
  assert.equal(match(b, d).parts.find((x) => x.id === "values").score, 100);
});
test("eksik veri cezalandırılmaz, iki yön zorunlu", () => {
  let a = person(),
    b = person();
  a.answers["5-0"] = { x: 3, want: 3, w: 2 };
  b.answers["5-0"] = { x: 3 };
  // b'nin bu kategoride beklentisi yok: kategori yok sayılır, sıfır puan sayılmaz.
  const life = match(a, b).parts.find((x) => x.id === "life");
  assert.equal(life.score, null);
  assert.equal(life.weight, 0);
});
