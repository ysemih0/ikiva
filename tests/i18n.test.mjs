// Çok dilli arayüz: eksik çeviri, katalog eşdeğerliği ve dilden bağımsız puanlama.
import test from "node:test";
import assert from "node:assert/strict";
import { extract } from "../scripts/i18n.mjs";
import {
  supported,
  source,
  detect,
  fromPath,
  pageOf,
  pathOf,
  format,
  translator,
  locales,
} from "../core/i18n/index.mjs";
import { translatorFor } from "../core/i18n/server.mjs";
import * as en from "../core/i18n/en/index.mjs";
import * as tr from "../core/tr.mjs";
import trSeo from "../core/i18n/tr/seo.mjs";
import { atlas } from "../core/atlas.mjs";
import { compare, modeIds } from "../core/modes.mjs";
import { match, profile } from "../core/model.mjs";

const bundles = { en };
const holes = (s) =>
  [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const tags = (s) => [...String(s).matchAll(/<(\w+)>/g)].map((m) => m[1]).sort();

test("her etkin dilde eksik çeviri anahtarı yok", () => {
  const keys = [...extract().keys()];
  assert.ok(keys.length > 500, "anahtar çıkarımı çalışıyor");
  for (const lang of supported.filter((l) => l !== source)) {
    const missing = keys.filter(
      (k) => !Object.hasOwn(bundles[lang].messages, k),
    );
    assert.deepEqual(missing, [], lang + " eksik anahtarlar");
  }
});

test("çeviriler aynı yer tutucuları ve etiketleri taşır", () => {
  for (const [key, value] of Object.entries(en.messages)) {
    const forms = typeof value === "object" ? Object.values(value) : [value];
    for (const v of forms) {
      assert.equal(typeof v, "string", key);
      assert.ok(v.trim().length > 0, "boş çeviri: " + key);
      // Çoğul biçimlerde sayı yer tutucusu bir biçimde düşebilir; diğerleri eşit olmalı.
      if (typeof value !== "object")
        assert.deepEqual(holes(v), holes(key), "yer tutucu: " + key);
      assert.deepEqual(tags(v), tags(key), "etiket: " + key);
    }
  }
});

test("madde kataloğu Türkçe ile aynı şekilde: kimlik, sıra, ters anahtar, alt boyut", () => {
  const e = en.items;
  assert.equal(e.sections.length, tr.sections.length);
  tr.sections.forEach((list, g) => {
    assert.equal(e.sections[g].length, list.length, "grup " + g);
    e.sections[g].forEach((text, i) =>
      assert.ok(text && !/[çğışöüÇĞİŞÖÜ]/.test(text), `${g}-${i}`),
    );
  });
  for (const name of [
    "traits",
    "endpoints",
    "values",
    "attachment",
    "goals",
    "ideas",
    "needs",
    "life",
    "names",
    "intros",
    "hints",
    "valueInfo",
    "priority",
    "genders",
  ])
    assert.equal(e[name].length, tr[name].length, name);
  // Seçenekli hedef maddeleri aynı sayıda seçenek taşır (cevap dizini korunur).
  tr.goals.forEach((g, i) =>
    assert.equal(
      String(e.goals[i]).split("|").length,
      String(g).split("|").length,
      "goals " + i,
    ),
  );
  // Modül maddelerinin alt boyut ve ters kodlama bilgisi aynı.
  for (const [g, list] of Object.entries(tr.modular))
    list.forEach((item, i) =>
      assert.deepEqual(e.modular[g][i].slice(1), item.slice(1), `${g}-${i}`),
    );
  assert.deepEqual(Object.keys(e.roles), Object.keys(tr.roles));
  assert.deepEqual(Object.keys(e.answerScales), Object.keys(tr.answerScales));
  for (const k of Object.keys(tr.answerScales))
    assert.equal(e.answerScales[k].length, 5, k);
});

test("IPIP: İngilizce maddeler özgün metin, Mini-IPIP dizinleri Donnellan 2006 ile aynı", () => {
  const item = (i) => en.items.sections[0][i];
  // Mini-IPIP dışadönüklük: 0, 5, 15, 30 (ipip.ori.org/MiniIPIPKey.htm)
  assert.deepEqual(
    tr.mini[0].map(item).sort(),
    [
      "Am the life of the party.",
      "Don't talk a lot.",
      "Keep in the background.",
      "Talk to a lot of different people at parties.",
    ].sort(),
  );
  // Ters maddeler: Türkçe katalogdaki anahtar aynen geçerli.
  assert.equal(item(1), "Feel little concern for others.");
  assert.equal(tr.big[1].reverse, true);
  assert.equal(item(4), "Have a rich vocabulary.");
  assert.equal(tr.big[4].reverse, false);
  assert.equal(item(9), "Have difficulty understanding abstract ideas.");
  assert.equal(tr.big[9].reverse, true);
});

// Örnek iki profil: aynı cevaplar hangi dilde girilmiş olursa olsun aynı anahtarlarla saklanır.
const person = (seed) => {
  const p = structuredClone({ ...tr.blank, birth: "1994-03-03" });
  const fill = (g, n, f) => {
    for (let i = 0; i < n; i++) p.answers[g + "-" + i] = { x: f(i) };
  };
  fill(0, 50, (i) => ((i * 7 + seed) % 5) + 1);
  fill(1, 10, (i) => ((i * 3 + seed) % 5) + 1);
  fill(4, 12, (i) => ((i + seed) % 5) + 1);
  fill(5, 13, (i) => ((i * 2 + seed) % 5) + 1);
  fill(7, 9, (i) => ((i + seed) % 5) + 1);
  fill(10, 6, (i) => ((i * 4 + seed) % 5) + 1);
  fill(11, 9, (i) => ((i + 2 * seed) % 5) + 1);
  fill(12, 16, (i) => ((i * 3 + seed) % 5) + 1);
  fill(13, 12, (i) => ((i + seed) % 5) + 1);
  return p;
};
// Metinleri ayıklar, sayısal yapı kalır.
const numbers = (v) =>
  JSON.parse(JSON.stringify(v, (k, x) => (typeof x === "string" ? "·" : x)));

test("aynı cevaplar iki dilde aynı puanı ve aynı yapıyı verir", () => {
  const a = person(1),
    b = person(3);
  const tt = translatorFor("tr"),
    te = translatorFor("en");
  assert.equal(te.lang, "en");
  for (const mode of modeIds) {
    const x = compare(a, b, mode, tt),
      y = compare(a, b, mode, te);
    assert.deepEqual(numbers(y), numbers(x), mode);
    assert.equal(x.score, y.score);
  }
  // Atlas: puanlar ve içgörü sayısı/düzeyi aynı, yalnız metin değişir.
  const ta = atlas(a, tt),
    ea = atlas(a, te);
  assert.deepEqual(numbers(ea), numbers(ta));
  assert.deepEqual(
    ea.insights.map((x) => [x.area, x.level]),
    ta.insights.map((x) => [x.area, x.level]),
  );
  // Romantik eşleşme ve kişilik puanı çeviriciye hiç bağlı değil.
  assert.deepEqual(profile(a), profile(structuredClone(a)));
  assert.deepEqual(match(a, b), match(structuredClone(a), structuredClone(b)));
});

test("İngilizce karşılaştırma metni Türkçe karakter içermez, Türkçe çıktı değişmedi", () => {
  const a = person(2),
    b = person(4);
  for (const mode of modeIds) {
    const y = compare(a, b, mode, translatorFor("en"));
    const text = JSON.stringify([
      y.strengths,
      y.complements,
      y.frictions,
      y.dims?.map((d) => d.label),
    ]);
    assert.ok(!/[çğışöüÇĞİŞÖÜ]/.test(text), mode + ": " + text);
    // Varsayılan çevirici Türkçe: eski çağrılar aynı çıktıyı verir.
    assert.deepEqual(compare(a, b, mode), compare(a, b, mode, translator()));
  }
  const ea = atlas(person(5), translatorFor("en"));
  assert.ok(
    !/[çğışöüÇĞİŞÖÜ]/.test(JSON.stringify(ea.insights)),
    JSON.stringify(ea.insights),
  );
});

test("dil seçimi: URL öneki, tarayıcı dili, desteklenmeyen dilde İngilizce", () => {
  assert.equal(detect(["tr-TR", "en"]), "tr");
  assert.equal(detect(["de-DE", "tr"]), "tr");
  assert.equal(detect(["de-DE", "fr"]), "en");
  assert.equal(detect(["en-GB"]), "en");
  assert.equal(detect([]), "en");
  assert.equal(fromPath("/en"), "en");
  assert.equal(fromPath("/en/science"), "en");
  assert.equal(fromPath("/bilim"), null);
  assert.equal(fromPath("/"), null);
  assert.equal(fromPath("/kayit"), null);
  assert.equal(pageOf("/"), "home");
  assert.equal(pageOf("/en/"), "home");
  assert.equal(pageOf("/bilim"), "science");
  assert.equal(pageOf("/en/science"), "science");
  assert.equal(pageOf("/en/privacy"), "privacy");
  assert.equal(pageOf("/kosullar"), "terms");
  assert.equal(pageOf("/kayit"), null);
  assert.equal(pageOf("/yonetim"), null);
  assert.equal(pathOf("science", "tr"), "/bilim");
  assert.equal(pathOf("science", "en"), "/en/science");
  assert.equal(pathOf("home", "en"), "/en");
  for (const l of supported) {
    assert.ok(locales[l].name && locales[l].tag);
    assert.deepEqual(Object.keys(locales[l].paths), Object.keys(trSeo));
  }
  assert.deepEqual(Object.keys(en.seo), Object.keys(trSeo));
});

test("biçimlendirme: yer tutucu ve çoğul", () => {
  assert.equal(format("en", "{0} of {1}", [2, 5]), "2 of 5");
  assert.equal(format("en", "Hi {name}", { name: "A" }), "Hi A");
  const plural = { one: "{0} question", other: "{0} questions" };
  assert.equal(format("en", plural, [1]), "1 question");
  assert.equal(format("en", plural, [3]), "3 questions");
  const t = translator("en");
  assert.equal(t("Kaydet"), "Save");
  assert.equal(t("Bilinmeyen metin"), "Bilinmeyen metin");
  assert.equal(translator("tr")("Kaydet"), "Kaydet");
  // Bilinmeyen dil kaynak dile düşer.
  assert.equal(translatorFor("xx").lang, "tr");
});
