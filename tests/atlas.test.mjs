import test from "node:test";
import assert from "node:assert/strict";
import { atlas, facets, axes } from "../core/atlas.mjs";
import { compare, modes, modeIds } from "../core/modes.mjs";
import { match } from "../core/model.mjs";
import {
  blank,
  sections,
  modular,
  group,
  names,
  intros,
  hints,
} from "../core/tr.mjs";
const person = () => structuredClone({ ...blank, birth: "1995-05-05" });
const fill = (p, g, xs) =>
  xs.forEach((x, i) => x && (p.answers[g + "-" + i] = { x }));

test("katalog: eski gruplar aynı, yeni gruplar iki haneli anahtarla okunur", () => {
  assert.equal(sections.length, 14);
  assert.equal(names.length, 14);
  assert.equal(intros.length, 14);
  assert.equal(hints.length, 14);
  // tr-1 madde sayıları değişmedi: eski yanıtlar aynı maddeleri gösterir.
  assert.deepEqual(
    sections.slice(0, 7).map((s) => s.length),
    [50, 10, 6, 8, 12, 13, 6],
  );
  assert.equal(group("13-4"), 13);
  assert.equal(group("1-9"), 1);
  for (const list of Object.values(modular))
    for (const [text] of list) assert.ok(text.length > 3);
});

test("alt boyutlar: ters madde, eksikte null, kısmi ortalama yok", () => {
  const p = person();
  // nfc: 0 (+), 1 (−), 2 (+)
  fill(p, 7, [5, 1, 5]);
  assert.equal(facets(p).nfc, 5);
  delete p.answers["7-2"];
  assert.equal(facets(p).nfc, null);
  fill(p, 11, [5, 5, 5, 5, 1, 1, 1, 3, 3]);
  const f = facets(p);
  assert.equal(f.intrinsic, 5);
  assert.equal(f.extrinsic, 1);
});

test("değer eksenleri ve atlas içgörüleri kanıt düzeyi taşır", () => {
  const p = person();
  // Özerklik ve yenilik yüksek, güvenlik/gelenek/uyum düşük
  fill(p, 1, [5, 5, 3, 3, 2, 1, 1, 1, 4, 4]);
  const a = atlas(p);
  assert.ok(axes(a.centered).change > 0);
  assert.ok(a.insights.length > 0);
  for (const x of a.insights) {
    assert.ok(["bulgu", "kuram", "yorum"].includes(x.level));
    assert.ok(x.title && x.text);
  }
  // Boş profil hata vermez, içgörü uydurmaz.
  assert.deepEqual(atlas(person()).insights, []);
});

test("ihtiyaç, esneklik ve değer-yaşantı kuralları", () => {
  const p = person();
  fill(p, 1, [5, 3, 3, 3, 2, 3, 1, 1, 4, 4]);
  fill(p, 9, [1, 5, 4, 2, 4, 2]); // özerklik düşük
  fill(p, 8, [1, 5, 1, 5, 3, 3, 5, 5]);
  const ids = atlas(p).insights.map((x) => x.title);
  assert.ok(ids.includes("Daha az beslenen ihtiyaç"));
  assert.ok(ids.includes("Değer ile yaşantı arasında boşluk"));
  assert.ok(ids.includes("Zor duygular yön verdiğinde"));
  assert.ok(ids.includes("Duygularını saklama eğilimi"));
});

test("modlar: romantik model aynen, diğerleri kendi boyutlarıyla", () => {
  const a = person(),
    b = person();
  for (const p of [a, b]) {
    fill(p, 12, [5, 5, 5, 5, 4, 2, 2, 3, 4, 1, 5, 2, 3, 2, 3, 4]);
    fill(p, 10, [5, 4, 2, 2, 4, 4]);
    fill(p, 7, [5, 1, 5, 5, 5, 1, 5, 5, 1]);
    fill(p, 13, [5, 2, 2, 3, 4, 3, 3, 4, 3, 4, 4, 4]);
  }
  fill(b, 13, [2, 5, 4, 3, 2, 4, 3, 4, 3, 4, 4, 4]);
  assert.deepEqual(
    JSON.stringify(compare(a, b, "romantic")),
    JSON.stringify({ mode: "romantic", ...match(a, b, true) }),
  );
  const friend = compare(a, b, "friend");
  assert.equal(friend.dims.length, modes.friend.dims.length);
  assert.equal(friend.dims.find((d) => d.id === "interests").score, 100);
  assert.ok(friend.unknown.includes("Sosyal ritim"));
  const mind = compare(a, b, "mind");
  assert.equal(mind.dims.find((d) => d.id === "open").score, 100);
  const project = compare(a, b, "project");
  assert.ok(project.complements.some((t) => t.includes("Fikir")));
  // Biri fikir/analiz, diğeri uygulama/düzen/kalite: ikili altı rolün çoğunu kapsar.
  assert.equal(project.dims.find((d) => d.id === "roles").score, 79);
  // Ağırlıklar her modda 100.
  for (const id of modeIds.filter((m) => m !== "romantic"))
    assert.equal(
      modes[id].dims.reduce((s, d) => s + d[3], 0),
      100,
    );
});

test("modlar: simetri, aralık ve gizli alanların sızmaması", () => {
  let seed = 7;
  const r = () => 1 + ((seed = (seed * 16807) % 2147483647) % 5);
  for (let n = 0; n < 200; n++) {
    const a = person(),
      b = person();
    for (const p of [a, b]) {
      for (const g of [1, 3, 5])
        sections[g].forEach((_, i) => (p.answers[g + "-" + i] = { x: r() }));
      for (const g of Object.keys(modular))
        modular[g].forEach(
          (_, i) => r() > 1 && (p.answers[g + "-" + i] = { x: r() }),
        );
    }
    for (const mode of ["friend", "mind", "project"]) {
      const x = compare(a, b, mode),
        y = compare(b, a, mode);
      assert.equal(x.score, y.score, mode);
      assert.equal(x.coverage, y.coverage);
      for (const d of x.dims)
        assert.ok(d.score == null || (d.score >= 0 && d.score <= 100));
      const text = JSON.stringify(x);
      // Duygu, ihtiyaç, bağlanma ve kişilik alanları raporda yok.
      for (const k of [
        "flex",
        "hold",
        "reframe",
        "autonomy",
        "relatedness",
        "attach",
        "scores",
      ])
        assert.ok(!text.includes('"' + k + '"'), k);
    }
  }
});

test("veri azsa genel puan gizli", () => {
  const a = person(),
    b = person();
  fill(a, 10, [5, 5, 5, 5, 5, 5]);
  fill(b, 10, [5, 5, 5, 5, 5, 5]);
  const x = compare(a, b, "friend");
  assert.equal(x.coverage, 15);
  assert.equal(x.score, null);
  assert.throws(() => compare(a, b, "yok"));
});
