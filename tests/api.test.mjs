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
  return (owner, op, b = {}, admin = false) =>
    service(db, owner, { op, ...b }, admin);
}
let info = { birth: "2000-02-28", consent: true, name: "Ada" };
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
  const { p } = await f("AA", "start", { age: 25, name: "Ada", consent: true });
  assert.equal(age(p.birth), 25);
  for (const x of [17, 3, "25"])
    await assert.rejects(
      f("BB", "start", { age: x, name: "Bora", consent: true }),
    );
  s.prepare("INSERT INTO sessions VALUES('d','AA',?)").run(Date.now() + 1e6);
  assert.equal(s.prepare("SELECT count(*) n FROM sessions").get().n, 1);
  await f("AA", "delete", { confirm: "SİL" });
  assert.equal(s.prepare("SELECT count(*) n FROM sessions").get().n, 0);
});
