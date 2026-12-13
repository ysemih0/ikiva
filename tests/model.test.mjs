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
