import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { service, sweep } from "../core/service.mjs";
import { terms } from "../core/access.mjs";
import test from "node:test";
import assert from "node:assert/strict";
const files = readdirSync("drizzle")
  .filter((x) => x.endsWith(".sql"))
  .sort();
const apply = (s, list) => {
  for (const file of list)
    s.exec(
      readFileSync("drizzle/" + file, "utf8").replaceAll(
        "--> statement-breakpoint",
        "",
      ),
    );
};
function fixture(s = new DatabaseSync(":memory:")) {
  apply(s, files);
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
  const f = (owner, op, b = {}, admin = false, now = Date.now()) =>
    service(db, owner, { op, ...b }, admin, now);
  return { f, s, db };
}
const start = (f, owner) =>
  f(owner, "start", { age: 30, name: "Ada", terms: true });
test("kayıt kullanım koşullarını ister, analiz izni istemez", async () => {
  const { f } = fixture();
  await assert.rejects(f("AA", "start", { age: 30, name: "Ada" }));
  await assert.rejects(
    f("AA", "start", { age: 30, name: "Ada", consent: true }),
  );
  const { p } = await start(f, "AA");
  assert.equal(p.terms.version, terms);
  assert.equal(p.consent, undefined);
});
test("özel nitelikli veri ayrı açık rıza olmadan saklanmaz, geri alınca silinir", async () => {
  const { f, s } = fixture();
  let { p, rev } = await start(f, "AA");
  const answers = { "2-0": { x: 1 }, "2-3": { x: 1, want: 1, w: 1 } };
  ({ p, rev } = await f("AA", "save", {
    p: { ...p, seek: [1], answers },
    rev,
  }));
  assert.deepEqual(p.seek, []);
  assert.equal(p.answers["2-3"], undefined);
  assert.equal(p.answers["2-0"].x, 1);
  await assert.rejects(f("AA", "special", { on: true, rev }));
  ({ p, rev } = await f("AA", "special", { on: true, consent: true, rev }));
  assert.ok(p.special.at);
  ({ p, rev } = await f("AA", "save", {
    p: { ...p, seek: [1], answers },
    rev,
  }));
  assert.deepEqual(p.seek, [1]);
  assert.equal(p.answers["2-3"].x, 1);
  ({ p, rev } = await f("AA", "special", { on: false, rev }));
  assert.equal(p.special, null);
  assert.deepEqual(p.seek, []);
  assert.equal(p.answers["2-3"], undefined);
  const stored = JSON.parse(s.prepare("SELECT data FROM people").get().data);
  assert.equal(stored.answers["2-3"], undefined);
  assert.equal(
    s.prepare("SELECT reason FROM erasures").get().reason,
    "special-withdrawn",
  );
});
test("eski koşullardaki hesap yalnız onay ve hak işlemlerini kullanır", async () => {
  const { f, s } = fixture();
  await start(f, "AA");
  s.exec("UPDATE people SET data=json_remove(data,'$.terms')");
  await assert.rejects(f("AA", "discover"), /Kullanım Koşullarını/);
  assert.ok((await f("AA", "export")).profile);
  await f("AA", "request", { kind: "bilgi", body: "Hangi verilerim var?" });
  const { p } = await f("AA", "terms", { terms: true });
  assert.equal(p.terms.version, terms);
  assert.ok(await f("AA", "matches"));
});
test("başvuru: kullanıcı yazar, yönetici yanıtlar, kullanıcı görür, bir yıl sonra silinir", async () => {
  const { f, s, db } = fixture();
  await start(f, "AA");
  await start(f, "mod");
  await assert.rejects(
    f("AA", "request", { kind: "x", body: "geçerli metin" }),
  );
  await assert.rejects(f("AA", "request", { kind: "silme", body: "kısa" }));
  let { requests } = await f("AA", "request", {
    kind: "silme",
    body: "Eski mesajlarımın silinmesini istiyorum.",
  });
  assert.equal(requests[0].state, "open");
  const queue = (await f("mod", "moderate", {}, true)).requests;
  assert.equal(queue.length, 1);
  await f(
    "mod",
    "moderate",
    { request: queue[0].id, answer: "Silindi." },
    true,
  );
  ({ requests } = await f("AA", "requests"));
  assert.equal(requests[0].answer, "Silindi.");
  assert.equal((await f("AA", "export")).requests.length, 1);
  await sweep(db, Date.now() + 366 * 86400000);
  assert.equal(s.prepare("SELECT count(*) n FROM requests").get().n, 0);
});
test("hesap silme imha kaydı bırakır; kimlik 35 gün sonra boşaltılır", async () => {
  const { f, s, db } = fixture();
  await start(f, "AA");
  await f("AA", "delete", { confirm: "SİL" });
  const row = s.prepare("SELECT * FROM erasures").get();
  assert.equal(row.reason, "account");
  assert.equal(row.owner, "AA");
  await sweep(db, Date.now() + 36 * 86400000);
  assert.equal(s.prepare("SELECT owner FROM erasures").get().owner, null);
  await sweep(db, Date.now() + 3 * 366 * 86400000);
  assert.equal(s.prepare("SELECT count(*) n FROM erasures").get().n, 0);
});
test("geçiş, ayrı rızası olmayan profillerdeki özel nitelikli veriyi siler", () => {
  const s = new DatabaseSync(":memory:");
  apply(
    s,
    files.filter((x) => x < "0005"),
  );
  const add = (id, data) =>
    s
      .prepare("INSERT INTO people VALUES(?,?,0,0,0,1,?)")
      .run(id, "o-" + id, JSON.stringify(data));
  add("a", { seek: [0], answers: { "2-3": { x: 1 }, "2-0": { x: 2 } } });
  add("b", { seek: [], answers: { "2-0": { x: 2 } } });
  add("c", { seek: [1], answers: {}, special: { at: 1 } });
  apply(
    s,
    files.filter((x) => x >= "0005"),
  );
  const get = (id) =>
    s.prepare("SELECT data,rev FROM people WHERE id=?").get(id);
  const a = JSON.parse(get("a").data);
  assert.deepEqual(a.seek, []);
  assert.equal(a.answers["2-3"], undefined);
  assert.equal(a.answers["2-0"].x, 2);
  assert.ok(a.specialCleared);
  assert.equal(get("a").rev, 2);
  assert.equal(get("b").rev, 1);
  assert.deepEqual(JSON.parse(get("c").data).seek, [1]);
  const log = s.prepare("SELECT reason,count FROM erasures").all();
  assert.deepEqual(
    log.map((r) => [r.reason, r.count]),
    [["special-migration", 1]],
  );
});
test("sürüm çakışmasında rıza geri alma imha kaydı düşmez", async () => {
  const { f, s } = fixture();
  let { rev } = await start(f, "AA");
  await assert.rejects(f("AA", "special", { on: false, rev: rev + 5 }));
  assert.equal(s.prepare("SELECT count(*) n FROM erasures").get().n, 0);
  await f("AA", "special", { on: false, rev });
  assert.equal(s.prepare("SELECT count(*) n FROM erasures").get().n, 1);
});
