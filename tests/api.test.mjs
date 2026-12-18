import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { service } from "../core/service.mjs";
import { age } from "../core/model.mjs";
import test from "node:test";
import assert from "node:assert/strict";
function fixture(s = new DatabaseSync(":memory:")) {
  for (const file of readdirSync("drizzle")
    .filter((x) => x.endsWith(".sql"))
    .sort())
    s.exec(
      readFileSync("drizzle/" + file, "utf8").replaceAll(
        "--> statement-breakpoint",
        "",
      ),
    );
  const db = {
    prepare: (q) => ({
      bind: (...v) => {
        let t = s.prepare(q);
        return {
          run: () => ({ meta: t.run(...v) }),
          first: () => t.get(...v),
          all: () => ({ results: t.all(...v) }),
        };
      },
    }),
    batch: (tasks) => tasks.map((t) => t.run()),
  };
  return (owner, op, b = {}, admin = false, now = Date.now()) =>
    service(db, owner, { op, ...b }, admin, now);
}
let info = { birth: "2000-02-28", terms: true, name: "Ada" };
async function setup(f, name) {
  let { p } = await f(name, "start", { ...info, name });
  p.city = "İzmit";
  p.answers = { "2-0": { x: 1 }, "0-0": { x: 5 } };
  p.visible = true;
  p.research = true;
  await f(name, "save", { p, rev: 1, share: true });
  return p;
}
test("kimlik, yaş, boş havuz, devam, çakışma", async () => {
  let f = fixture();
  await assert.rejects(f(null, "me"));
  await assert.rejects(f("AA", "start", { ...info, birth: "2020-02-03" }));
  let p = await setup(f, "AA");
  assert.equal((await f("AA", "me")).p.answers["0-0"].x, 5);
  assert.equal((await f("AA", "discover")).cards.length, 0);
  await assert.rejects(f("AA", "save", { p, rev: 1 }));
  await assert.rejects(
    f("AA", "save", { p: { ...p, min: 79, max: 30 }, rev: 2 }),
  );
});
test("iki yön, mesaj geçmişi, yetki, moderasyon, engel, silme", async () => {
  let f = fixture();
  await setup(f, "AA");
  await setup(f, "BB");
  let card = (await f("AA", "discover")).cards[0],
    id = card.id;
  assert.ok(!("answers" in card) && !("birth" in card));
  await f("AA", "like", { id });
  await assert.rejects(f("AA", "send", { id, body: "selam" }));
  let aid = (await f("BB", "discover")).cards[0].id;
  assert.ok((await f("BB", "like", { id: aid })).paired);
  await f("AA", "send", { id, body: "selam" });
  await assert.rejects(f("AA", "send", { id, body: "selam" }));
  // Karşılıklı eşleşmede düşünce kartları görünür.
  await f("BB", "think", { prompt: "d8", body: "Uzun yürüyüş" });
  assert.equal(
    (await f("AA", "thoughts", { id })).thoughts[0].body,
    "Uzun yürüyüş",
  );
  assert.equal((await f("BB", "matches")).list[0].unread, 1);
  assert.equal(
    (await f("BB", "messages", { id: aid })).messages[0].body,
    "selam",
  );
  assert.equal((await f("BB", "matches")).list[0].unread, 0);
  await f("AA", "feedback", {
    id,
    stage: 0,
    data: { fit: 3, communication: 2, met: false },
  });
  await f("AA", "report", { id, reason: "spam" });
  await assert.rejects(f("AA", "moderate"));
  let row = (await f("AA", "moderate", {}, true)).queue[0];
  assert.equal(row.reason, "spam");
  assert.ok(!row.body);
  await f("AA", "moderate", { id: row.id, state: "suspended" }, true);
  await assert.rejects(f("BB", "messages", { id: aid }));
  await f("AA", "moderate", { id: row.id, state: "restored" }, true);
  await f("BB", "block", { id: aid });
  await assert.rejects(f("AA", "messages", { id }));
  assert.equal((await f("AA", "matches")).list.length, 0);
  await f("BB", "delete", { confirm: "SİL" });
  assert.equal((await f("BB", "me")).p, null);
  assert.equal((await f("AA", "export")).sent.length, 0);
});
test("davet çift onayı, tek kullanım ve iptal", async () => {
  let f = fixture();
  for (let x of ["AA", "BB", "CC"]) await f(x, "start", info);
  let { token } = await f("AA", "invite");
  await f("BB", "accept", { token, consent: true });
  await assert.rejects(f("CC", "accept", { token, consent: true }));
  assert.equal((await f("BB", "links")).list[0].summary.result, null);
  await f("AA", "confirm", { token, consent: true });
  assert.ok((await f("BB", "links")).list[0].summary.result);
  await f("BB", "revoke", { token });
  assert.equal((await f("AA", "links")).list.length, 0);
});
test("davet modu: rapor seçilen türde, keşif modülü doğrulaması", async () => {
  let f = fixture();
  for (let x of ["AA", "BB"]) await f(x, "start", info);
  await assert.rejects(f("AA", "invite", { mode: "baska" }), { status: 400 });
  let { token, mode } = await f("AA", "invite", { mode: "project" });
  assert.equal(mode, "project");
  await f("BB", "accept", { token, consent: true });
  await f("AA", "confirm", { token, consent: true });
  const [l] = (await f("BB", "links")).list;
  assert.equal(l.mode, "project");
  assert.equal(l.summary.result.mode, "project");
  assert.ok(Array.isArray(l.summary.result.dims));
  // Yeni modüller yalnız kendi yanıtı: beklenti/önem reddedilir, iki haneli grup kabul edilir.
  const { p, rev } = await f("AA", "me");
  const ok = { ...p, answers: { "12-3": { x: 5 }, "13-0": { x: 4 } } };
  assert.equal((await f("AA", "save", { p: ok, rev })).p.answers["12-3"].x, 5);
  const bad = { ...p, answers: { "12-3": { x: 5, want: 4, w: 2 } } };
  await assert.rejects(f("AA", "save", { p: bad, rev: rev + 1 }), {
    status: 400,
  });
  await assert.rejects(
    f("AA", "save", {
      p: { ...p, answers: { "14-0": { x: 3 } } },
      rev: rev + 1,
    }),
  );
});
test("düşünce kartları: sınır, görünürlük, şikâyet, silme", async () => {
  let f = fixture();
  for (let x of ["AA", "BB", "CC"]) await f(x, "start", info);
  await assert.rejects(f("AA", "think", { prompt: "d99", body: "x y" }), {
    status: 400,
  });
  for (const prompt of ["d1", "d2", "d3"])
    await f("AA", "think", { prompt, body: "  Kısa bir düşünce " + prompt });
  // Aynı soru güncellenir, dördüncü kart açılmaz.
  await f("AA", "think", { prompt: "d1", body: "Yeni hâli" });
  await assert.rejects(f("AA", "think", { prompt: "d4", body: "fazla" }), {
    status: 400,
  });
  await assert.rejects(
    f("AA", "think", { prompt: "d4", body: "x".repeat(281) }),
  );
  let mine = (await f("AA", "mythoughts")).thoughts;
  assert.equal(mine.length, 3);
  assert.equal(mine.find((t) => t.prompt === "d1").body, "Yeni hâli");
  assert.equal(mine.find((t) => t.prompt === "d2").body, "Kısa bir düşünce d2");
  // Bağlantı yokken ve onaysız davette karşı taraf göremez.
  let { token } = await f("AA", "invite", { mode: "mind" });
  await f("BB", "accept", { token, consent: true });
  const id = (await f("BB", "links")).list[0].summary.id;
  await assert.rejects(f("BB", "thoughts", { id }), { status: 403 });
  await assert.rejects(f("CC", "thoughts", { id }), { status: 403 });
  await assert.rejects(
    f("BB", "report", { id, kind: "thought", reason: "x y z" }),
  );
  await f("AA", "confirm", { token, consent: true });
  assert.equal((await f("BB", "thoughts", { id })).thoughts.length, 3);
  assert.ok(!("at" in (await f("BB", "thoughts", { id })).thoughts[0]));
  await assert.rejects(f("CC", "thoughts", { id }), { status: 403 });
  // Şikâyet: moderatör kartları görür ve kaldırır.
  await f("BB", "report", { id, kind: "thought", reason: "uygunsuz" });
  const row = (await f("AA", "moderate", {}, true)).queue[0];
  assert.equal(row.kind, "thought");
  assert.equal(
    (await f("AA", "moderate", { thought: row.id }, true)).thoughts.length,
    3,
  );
  await f("AA", "moderate", { id: row.id, state: "removed" }, true);
  assert.equal((await f("AA", "mythoughts")).thoughts.length, 0);
  // Silme ve dışa aktarma.
  await f("AA", "think", { prompt: "d5", body: "tekrar" });
  assert.equal((await f("AA", "export")).thoughts.length, 1);
  await f("AA", "think", { prompt: "d5", body: "" });
  assert.equal((await f("AA", "mythoughts")).thoughts.length, 0);
  await f("AA", "think", { prompt: "d6", body: "son" });
  await f("BB", "block", { id });
  await assert.rejects(f("BB", "thoughts", { id }));
  await f("AA", "delete", { confirm: "SİL" });
  await assert.rejects(f("BB", "thoughts", { id }));
});
test("mod keşfi: ayrı açılış, yaş, cinsiyet, eşleşme, sohbet, engel", async () => {
  const { sections } = await import("../core/tr.mjs");
  let f = fixture();
  const ids = {};
  for (const [name, gender] of [
    ["AA", 0],
    ["BB", 1],
    ["CC", 0],
  ]) {
    let { p } = await f(name, "start", { ...info, name });
    p.city = "İzmit";
    p.gender = gender;
    p.answers = {};
    sections.forEach((items, g) =>
      items.forEach((_, i) => {
        if (g + "-" + i !== "2-3")
          p.answers[g + "-" + i] = { x: g === 2 ? 1 : 4 };
      }),
    );
    await f(name, "save", { p, rev: 1 });
  }
  const circle = (modes, extra = {}) => ({
    modes,
    min: 18,
    max: 60,
    same: false,
    ...extra,
  });
  const set = async (who, c, share = true) => {
    const { rev } = await f(who, "me");
    return f(who, "circle", { circle: c, rev, share });
  };
  await assert.rejects(set("AA", circle(["friend"]), false), { status: 400 });
  await assert.rejects(set("AA", circle(["romantic"])));
  await assert.rejects(set("AA", circle(["friend"], { min: 50, max: 30 })));
  await set("AA", circle(["friend"]));
  await set("BB", circle(["friend", "mind"]));
  // Romantik keşif ayrı kalır; açılmamış mod kapalı.
  await assert.rejects(f("AA", "discover"), { status: 403 });
  await assert.rejects(f("AA", "discover", { mode: "mind" }), { status: 403 });
  let cards = (await f("AA", "discover", { mode: "friend" })).cards;
  assert.equal(cards.length, 1);
  const bb = cards[0].id;
  assert.equal(cards[0].result.mode, "friend");
  assert.ok(!("answers" in cards[0]));
  // CC modu açmadığı için görünmez; açınca görünür, yaş aralığı dışında kalınca kaybolur.
  await set("CC", circle(["friend"]));
  assert.equal((await f("AA", "discover", { mode: "friend" })).cards.length, 2);
  await set("CC", circle(["friend"], { min: 40, max: 60 }));
  assert.equal((await f("AA", "discover", { mode: "friend" })).cards.length, 1);
  // Aynı cinsiyet seçeneği iki yönde uygulanır.
  await set("AA", circle(["friend"], { same: true }));
  assert.equal((await f("AA", "discover", { mode: "friend" })).cards.length, 0);
  assert.equal((await f("BB", "discover", { mode: "friend" })).cards.length, 0);
  await set("AA", circle(["friend"]));
  // Beğeni modda kaydedilir; karşılıklı olunca sohbet açılır.
  assert.equal(
    (await f("AA", "like", { id: bb, mode: "friend" })).paired,
    false,
  );
  await assert.rejects(f("AA", "like", { id: bb, mode: "friend" }));
  await assert.rejects(f("AA", "like", { id: bb, mode: "mind" }));
  await assert.rejects(f("AA", "send", { id: bb, body: "selam" }));
  const aa = (await f("BB", "discover", { mode: "friend" })).cards[0].id;
  assert.ok((await f("BB", "like", { id: aa, mode: "friend" })).paired);
  const [m] = (await f("AA", "matches")).list;
  assert.deepEqual(m.modes, ["friend"]);
  assert.equal(m.feedback, false);
  assert.ok(m.wait > 0);
  await f("AA", "send", { id: bb, body: "selam" });
  assert.equal((await f("BB", "matches")).list[0].unread, 1);
  assert.equal(
    (await f("BB", "messages", { id: aa })).messages[0].body,
    "selam",
  );
  assert.equal((await f("BB", "matches")).list[0].unread, 0);
  assert.ok((await f("BB", "reveal", { id: aa })).wait > 0);
  await assert.rejects(
    f("AA", "feedback", {
      id: bb,
      stage: 0,
      data: { fit: 3, communication: 2, met: false },
    }),
  );
  assert.equal((await f("AA", "export")).ties.length, 1);
  // Engel her modu kapatır.
  await f("BB", "block", { id: aa });
  await assert.rejects(f("AA", "send", { id: bb, body: "hâlâ?" }));
  assert.equal((await f("AA", "matches")).list.length, 0);
  assert.equal((await f("CC", "discover", { mode: "friend" })).cards.length, 0);
  // Modu kapatan keşiften çıkar.
  await set("CC", circle(["friend"]));
  await set("AA", circle([]));
  assert.ok(
    !(await f("CC", "discover", { mode: "friend" })).cards.some(
      (c) => c.id === aa,
    ),
  );
});
test("kota", async () => {
  let f = fixture();
  await f("AA", "start", info);
  for (let i = 0; i < 4; i++) await f("AA", "invite");
  await assert.rejects(f("AA", "invite"), { status: 429 });
});
test("görünürlük, şikâyet ve üçüncü kişinin mesaj sınırı", async () => {
  let f = fixture();
  let p = await setup(f, "AA");
  await setup(f, "BB");
  await f("CC", "start", info);
  let id = (await f("AA", "discover")).cards[0].id;
  await f("AA", "like", { id });
  await f("BB", "like", { id: (await f("BB", "discover")).cards[0].id });
  await assert.rejects(f("CC", "messages", { id }));
  await assert.rejects(f("CC", "send", { id, body: "deneme" }));
  await assert.rejects(f("CC", "report", { id, reason: "spam" }));
  await f("AA", "save", { p: { ...p, visible: false }, rev: 2 });
  await assert.rejects(f("AA", "discover"));
  assert.equal((await f("AA", "matches")).list.length, 1);
});
test("izin geri alma ve iki sayfada benzersiz adaylar", async () => {
  let f = fixture(),
    p = await setup(f, "AA");
  for (let i = 0; i < 46; i++) await setup(f, "B" + i);
  let a = await f("AA", "discover");
  let b = await f("AA", "discover", { after: a.after });
  assert.equal(a.cards.length, 40);
  assert.equal(b.cards.length, 6);
  assert.equal(new Set([...a.cards, ...b.cards].map((x) => x.id)).size, 46);
  assert.equal((await f("AA", "export")).exposures.length, 46);
  await f("AA", "save", { p: { ...p, research: false }, rev: 2 });
  assert.equal((await f("AA", "export")).exposures.length, 0);
});
test("yalnız yanıtlar taşınır, keşif kapalı kalır", async () => {
  const f = fixture();
  const r = await f("AA", "start", {
    ...info,
    transfer: {
      answers: { "0-0": { x: 4 } },
      step: 1,
      visible: true,
      research: true,
    },
  });
  assert.equal(r.p.step, 1);
  assert.equal(r.p.answers["0-0"].x, 4);
  assert.equal(r.p.visible, false);
  assert.equal(r.p.research, false);
  await assert.rejects(
    f("BB", "start", {
      ...info,
      transfer: { answers: { "0-0": { x: 99 } }, step: 1 },
    }),
  );
});
test("yaşla kayıt, reşit olmayan ret ve oturumun profil silinince kalkması", async () => {
  const s = new DatabaseSync(":memory:");
  const f = fixture(s);
  const { p } = await f("AA", "start", { age: 25, name: "Ada", terms: true });
  assert.equal(age(p.birth), 25);
  for (const x of [17, 3, "25"])
    await assert.rejects(
      f("BB", "start", { age: x, name: "Bora", terms: true }),
    );
  s.prepare("INSERT INTO sessions VALUES('d','AA',?)").run(Date.now() + 1e6);
  assert.equal(s.prepare("SELECT count(*) n FROM sessions").get().n, 1);
  await f("AA", "delete", { confirm: "SİL" });
  assert.equal(s.prepare("SELECT count(*) n FROM sessions").get().n, 0);
});
test("reveal: karşılıklı, 10 dakika, iki fotoğraf, şikâyet ve kaldırma", async () => {
  const s = new DatabaseSync(":memory:");
  const f = fixture(s);
  const pic = (c) => "data:image/jpeg;base64,/9j/" + c.repeat(40);
  await setup(f, "AA");
  await setup(f, "BB");
  await setup(f, "CC");
  await assert.rejects(
    f("AA", "photo", { data: "data:image/png;base64,iVBOR" }),
  );
  await assert.rejects(
    f("AA", "photo", { data: "data:image/jpeg;base64,/9j/<script>" }),
  );
  await f("AA", "photo", { data: pic("A") });
  assert.equal((await f("AA", "myphoto")).photo, pic("A"));
  const bb = (await f("AA", "discover")).cards.find((c) => c.name === "BB").id;
  const aa = (await f("BB", "discover")).cards.find((c) => c.name === "AA").id;
  await assert.rejects(f("AA", "reveal", { id: bb }));
  await f("AA", "like", { id: bb });
  await f("BB", "like", { id: aa });
  const t = Date.now();
  let r = await f("AA", "reveal", { id: bb }, false, t + 11 * 60000);
  assert.equal(r.photo, null);
  assert.equal(r.theirs, false);
  await f("BB", "photo", { data: pic("B") });
  r = await f("BB", "reveal", { id: aa }, false, t + 60000);
  assert.ok(r.wait > 0 && r.photo === null);
  assert.equal(
    (await f("BB", "matches", {}, false, t + 60000)).list[0].photos,
    2,
  );
  r = await f("BB", "reveal", { id: aa }, false, t + 11 * 60000);
  assert.equal(r.photo, pic("A"));
  assert.equal(
    (await f("AA", "reveal", { id: bb }, false, t + 11 * 60000)).photo,
    pic("B"),
  );
  const cc = (await f("CC", "discover")).cards[0].id;
  await assert.rejects(f("CC", "reveal", { id: cc === aa ? aa : bb }));
  await assert.rejects(
    f("CC", "report", { id: aa, kind: "photo", reason: "sahte" }),
  );
  await f("BB", "report", { id: aa, kind: "photo", reason: "Yapay zekâ gibi" });
  const row = (await f("CC", "moderate", {}, true)).queue[0];
  assert.equal(row.kind, "photo");
  assert.equal(
    (await f("CC", "moderate", { photo: row.id }, true)).photo,
    pic("A"),
  );
  await f("CC", "moderate", { id: row.id, state: "removed" }, true);
  assert.equal((await f("AA", "myphoto")).photo, null);
  assert.equal((await f("CC", "moderate", {}, true)).queue.length, 0);
  await f("BB", "delete", { confirm: "SİL" });
  assert.equal(s.prepare("SELECT count(*) n FROM photos").get().n, 0);
});

test("keşif il merkezine göre sıralanır, uzak ve serbest şehirleri elemez", async () => {
  const f = fixture();
  await setup(f, "AA");
  async function add(name, city, cityWeight = 0) {
    const p = await setup(f, name);
    await f(name, "save", { p: { ...p, city, cityWeight }, rev: 2 });
  }
  await add("BB", "Van");
  await add("CC", "İSTANBUL");
  await add("DD", "SAKARYA");
  await add("EE", "Kocaeli");
  await add("FF", "Berlin");
  await add("GG", "Ankara", 3);
  const { cards } = await f("AA", "discover");
  assert.deepEqual(
    cards.map((c) => c.name),
    ["EE", "DD", "CC", "BB", "FF"],
  );
  const far = cards.find((c) => c.name === "BB");
  assert.equal(far.result.score, cards[0].result.score);
  await f("AA", "like", { id: far.id });
  const a = (await f("BB", "discover")).cards.find((c) => c.name === "AA");
  assert.ok((await f("BB", "like", { id: a.id })).paired);
});
test("ilk sayfada yakın adaylar önde, sonraki sayfada tekrar yok", async () => {
  const f = fixture();
  await setup(f, "AA");
  for (let i = 0; i < 45; i++) {
    const name = "M" + i,
      p = await setup(f, name);
    await f(name, "save", {
      p: { ...p, city: i < 42 ? "Van" : i === 42 ? "Kocaeli" : "Bursa" },
      rev: 2,
    });
  }
  const first = await f("AA", "discover");
  const next = await f("AA", "discover", { after: first.after });
  const all = [...first.cards, ...next.cards];
  assert.deepEqual(
    all.map((c) => c.city),
    ["Kocaeli", "Bursa", "Bursa", ...Array(42).fill("Van")],
  );
  assert.equal(new Set(all.map((c) => c.id)).size, 45);
  assert.equal(next.after, null);
});
test("dil: aynı davet raporu iki dilde aynı puan, metin istenen dilde", async () => {
  const f = fixture();
  for (const x of ["AA", "BB"]) await f(x, "start", info);
  for (const [x, seed] of [
    ["AA", 1],
    ["BB", 3],
  ]) {
    const { p, rev } = await f(x, "me");
    const answers = {};
    for (let i = 0; i < 16; i++)
      answers["12-" + i] = { x: ((i + seed) % 5) + 1 };
    for (let i = 0; i < 6; i++)
      answers["10-" + i] = { x: ((i * 2 + seed) % 5) + 1 };
    for (let i = 0; i < 9; i++)
      answers["11-" + i] = { x: ((i + seed) % 5) + 1 };
    for (let i = 0; i < 13; i++)
      answers["5-" + i] = { x: ((i * 3 + seed) % 5) + 1 };
    await f(x, "save", { p: { ...p, answers }, rev });
  }
  // Davet eden Türkçe, kabul eden İngilizce arayüz kullanıyor.
  const { token } = await f("AA", "invite", { mode: "friend", lang: "tr" });
  await f("BB", "accept", { token, consent: true, lang: "en" });
  await f("AA", "confirm", { token, consent: true, lang: "tr" });
  const tr = (await f("BB", "links", { lang: "tr" })).list[0].summary.result;
  const en = (await f("BB", "links", { lang: "en" })).list[0].summary.result;
  const other = (await f("BB", "links", { lang: "de" })).list[0].summary.result;
  assert.ok(tr.score != null);
  assert.equal(en.score, tr.score);
  assert.equal(en.coverage, tr.coverage);
  assert.deepEqual(
    en.dims.map((d) => d.score),
    tr.dims.map((d) => d.score),
  );
  assert.ok(tr.dims.some((d) => /ı|ş|ğ/.test(d.label)));
  assert.ok(en.dims.every((d) => !/[çğışöüİ]/.test(d.label)));
  // Desteklenmeyen dil kaynak dile düşer, hata vermez.
  assert.deepEqual(other, tr);
});
test("ülke: isteğe bağlı ISO kodu, geçersizi reddedilir, eski profiller bozulmaz", async () => {
  const f = fixture();
  const p = await setup(f, "AA");
  assert.equal(p.country, undefined);
  let r = await f("AA", "save", {
    p: { ...p, country: "DE", city: "Berlin" },
    rev: 2,
  });
  assert.equal(r.p.country, "DE");
  await assert.rejects(
    f("AA", "save", { p: { ...r.p, country: "Almanya" }, rev: r.rev }),
  );
  await assert.rejects(
    f("AA", "save", { p: { ...r.p, country: "XX" }, rev: r.rev }),
  );
  r = await f("AA", "save", { p: { ...r.p, country: "" }, rev: r.rev });
  assert.equal(r.p.country, "");
  // Kartta ülke görünür, dil veya vatandaşlık alanı yok.
  await setup(f, "BB");
  await f("AA", "save", {
    p: { ...r.p, country: "DE", city: "Berlin" },
    rev: r.rev,
  });
  const card = (await f("BB", "discover")).cards.find((c) => c.name === "AA");
  assert.equal(card.country, "DE");
  assert.ok(!("lang" in card) && !("nationality" in card));
});

test("gelen davet durumu: onaydan önce özel bilgi yok, rapor yalnız alıcıya", async () => {
  const f = fixture();
  for (const owner of ["AA", "BB", "CC"]) await setup(f, owner);
  const start = Date.now();
  const { token } = await f("AA", "invite", { mode: "friend" }, false, start);
  const status = (owner, now = start) =>
    f(owner, "inviteStatus", { token }, false, now);

  await assert.rejects(status(null), { status: 401 });
  assert.deepEqual(await status("AA"), { state: "own", mode: "friend" });
  assert.deepEqual(await status("BB"), { state: "available", mode: "friend" });
  assert.equal((await f("AA", "links")).list[0].summary, null);
  await f("BB", "accept", { token, consent: true });
  assert.deepEqual(await status("BB"), { state: "pending", mode: "friend" });
  assert.deepEqual(await status("CC"), { state: "used" });
  await f("AA", "confirm", { token, consent: true });
  const confirmed = await status("BB");
  assert.equal(confirmed.state, "confirmed");
  assert.equal(confirmed.mode, "friend");
  assert.deepEqual(confirmed.summary, (await f("BB", "links")).list[0].summary);
  assert.deepEqual(await status("CC"), { state: "used" });
  assert.deepEqual(await status("BB", start + 7 * 86400000), {
    state: "expired",
  });
  await f("BB", "revoke", { token });
  assert.deepEqual(await status("BB"), { state: "unavailable" });
  assert.deepEqual(await f("BB", "inviteStatus", { token: "bad" }), {
    state: "unavailable",
  });
});

test("gelen davet durumunda engellenen gönderen görünmez", async () => {
  const f = fixture();
  await setup(f, "AA");
  await setup(f, "BB");
  const { token } = await f("AA", "invite");
  const peer = (await f("AA", "discover")).cards[0].id;
  await f("AA", "block", { id: peer });
  assert.deepEqual(await f("BB", "inviteStatus", { token }), {
    state: "unavailable",
  });
});

test("oluştururken onay verilen davet yalnız kabulden sonra iki tarafa açılır", async () => {
  const f = fixture();
  for (const name of ["AA", "BB", "CC"]) await setup(f, name);
  const id = (await f("BB", "discover")).cards.find((x) => x.name === "AA").id;
  const { token } = await f("AA", "invite", {
    mode: "romantic",
    consent: true,
  });
  await f("AA", "think", { prompt: "d8", body: "Yürüyüş" });
  assert.deepEqual(await f("BB", "inviteStatus", { token }), {
    state: "available",
    mode: "romantic",
  });
  assert.equal((await f("AA", "links")).list[0].summary, null);
  await assert.rejects(f("BB", "thoughts", { id }));
  await assert.rejects(f("BB", "accept", { token }));
  await assert.rejects(f("AA", "accept", { token, consent: true }));
  await f("BB", "accept", { token, consent: true });
  const recipient = await f("BB", "inviteStatus", { token });
  assert.equal(recipient.state, "confirmed");
  assert.equal(recipient.summary.id, id);
  const host = (await f("AA", "links")).list[0].summary;
  assert.equal(host.name, "BB");
  assert.ok(host.result);
  assert.deepEqual(recipient.summary, (await f("BB", "links")).list[0].summary);
  assert.equal((await f("BB", "thoughts", { id })).thoughts[0].body, "Yürüyüş");
  assert.deepEqual(await f("CC", "inviteStatus", { token }), { state: "used" });
  await assert.rejects(f("CC", "accept", { token, consent: true }));
  await assert.rejects(f("CC", "thoughts", { id }));
  const later = Date.now() + 8 * 86400000;
  assert.deepEqual(await f("BB", "inviteStatus", { token }, false, later), {
    state: "expired",
  });
  await assert.rejects(f("BB", "thoughts", { id }, false, later));
  await f("BB", "revoke", { token });
  await assert.rejects(f("BB", "thoughts", { id }));
  assert.equal((await f("AA", "links")).list.length, 0);
});

test("oluştururken onaylanan bağlantıda engel kabulü de önler", async () => {
  const f = fixture();
  await setup(f, "AA");
  await setup(f, "BB");
  const { token } = await f("AA", "invite", { consent: true });
  const id = (await f("AA", "discover")).cards[0].id;
  await f("AA", "block", { id });
  await assert.rejects(f("BB", "accept", { token, consent: true }));
  assert.equal((await f("AA", "links")).list[0].summary, null);
});

test("yeni bağlantılar eski etkin raporları erişilemez yapmaz", async () => {
  const f = fixture();
  await setup(f, "AA");
  await setup(f, "BB");
  const { token } = await f("AA", "invite", { consent: true });
  await f("BB", "accept", { token, consent: true });
  for (let i = 0; i < 20; i++)
    await f(
      "AA",
      "invite",
      { consent: true },
      false,
      Date.now() + (i + 1) * 60000,
    );
  const first = await f("AA", "links");
  assert.equal(first.list.length, 20);
  assert.equal(first.more, true);
  assert.equal(
    first.list.every((l) => l.summary == null),
    true,
  );
  const next = await f("AA", "links", { page: 1 });
  assert.equal(next.list.length, 1);
  assert.equal(next.list[0].token, token);
  assert.ok(next.list[0].summary.result);
  assert.equal(next.more, false);
});
