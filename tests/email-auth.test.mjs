import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { createHmac, timingSafeEqual } from "node:crypto";
import { open } from "../server/d1.mjs";
import { createEmailAuth, normalizeMailbox } from "../server/email-auth.mjs";
import { derive } from "../core/password.mjs";
import { notice } from "../core/access.mjs";
register("../server/loader.mjs", import.meta.url);
if (!crypto.subtle.timingSafeEqual)
  crypto.subtle.timingSafeEqual = (a, b) =>
    a.byteLength === b.byteLength && timingSafeEqual(a, b);
const { default: worker } = await import("../worker/index.mjs");
const origin = "https://ikiva.test",
  pepper = "unit-only-not-production-".repeat(3),
  ip = "192.0.2.7";
const grant = { limit: async () => ({ success: true }) };
function fixture(t, enabled = true) {
  const DB = open(":memory:");
  for (const f of readdirSync("drizzle")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    DB.sqlite.exec(
      readFileSync("drizzle/" + f, "utf8").replaceAll(
        "--> statement-breakpoint",
        "",
      ),
    );
  t.after(() => DB.sqlite.close());
  let clock = Date.now();
  const sent = [],
    pending = [];
  const mail = {
    send: async (m) => {
      sent.push(m);
    },
    providerNotice: { tr: "yerel test", en: "local test" },
  };
  const env = {
    AUTH_PEPPER: pepper,
    QA_ONLY: "isolated",
    DB,
    REQUESTS: grant,
    LOGIN: grant,
    SIGNUPS: grant,
  };
  const set = (e) =>
    (env.MAIL_ACCOUNT = createEmailAuth(
      DB.sqlite,
      pepper,
      e ? mail : null,
      () => clock,
    ));
  set(enabled);
  async function req(op, body = {}, cookie = "", address = ip) {
    const res = await worker.fetch(
      new Request(origin + "/api", {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          "x-ikiva": "1",
          cookie,
          "cf-connecting-ip": address,
        },
        body: JSON.stringify({ op, ...body }),
      }),
      env,
      { waitUntil: (p) => pending.push(p) },
    );
    await Promise.all(pending);
    return {
      status: res.status,
      data: await res.json(),
      cookie: res.headers.get("set-cookie")?.split(";")[0],
    };
  }
  const fresh = (address = ip) => {
    const n = Date.now() - 1900;
    return [
      n,
      createHmac("sha256", pepper)
        .update("form:" + address + ":" + origin + ":" + n)
        .digest("hex"),
    ];
  };
  const details = (uname = "user_one") => ({
    username: uname,
    name: "Ada",
    age: 26,
    notice,
    adult: true,
    informed: true,
    terms: true,
    challenge: fresh(),
  });
  const proof = async (user, pw = "A valid synthetic password!") =>
    derive(pw, (await req("salt", { username: user })).data.salt);
  const start = (purpose, email, opts = {}, cookie = "") =>
    req("emailStart", { purpose, email, challenge: fresh(), ...opts }, cookie);
  const finish = (purpose, email, ticket, code, opts = {}, cookie = "") =>
    req("emailFinish", { purpose, email, ticket, code, ...opts }, cookie);
  const after = (ms) => (clock += ms);
  return {
    env,
    db: DB.sqlite,
    req,
    details,
    proof,
    start,
    finish,
    set,
    after,
    sent,
    fresh,
  };
}
const addr = "synthetic+one@example.test",
  pass = "A valid synthetic password!";
test("legacy signup/recovery remain available with mail off", async (t) => {
  const f = fixture(t, false);
  const details = f.details(),
    proof = await f.proof(details.username);
  const r = await f.req("signup", { ...details, proof });
  assert.equal(r.status, 200);
  assert.match(r.data.recovery, /^[a-f0-9]{64}$/);
  assert.equal(r.data.emailVerified, false);
  const policy = (await f.req("policy")).data;
  assert.equal(policy.emailAuth, false);
  assert.equal(policy.emailLogin, false);
  assert.equal(
    (await f.req("loginEmail", { email: addr, password: pass })).status,
    503,
  );
  assert.equal((await f.start("reset", addr)).status, 503);
  const rec = await f.req("recover", {
    username: details.username,
    proof,
    recovery: r.data.recovery,
  });
  assert.equal(rec.status, 200);
});
test("verified signup, private identities, mailbox + username login, reset and deletion through same-site worker API", async (t) => {
  const f = fixture(t);
  const d = f.details(),
    proof = await f.proof(d.username);
  assert.equal((await f.req("policy")).data.emailAuth, true);
  assert.equal((await f.req("signup", { ...d, proof })).status, 409);
  assert.notEqual(
    (await f.req("signup", { ...d, proof, setup: "not-a-valid-setup" })).status,
    200,
  );
  const a = await f.start("signup", addr, d);
  assert.equal(a.status, 200);
  assert.equal(f.sent.length, 1);
  const code = f.sent.at(-1).code;
  assert.match(code, /^\d{6}$/);
  assert.deepEqual(Object.keys(f.sent[0]).sort(), [
    "code",
    "lang",
    "purpose",
    "to",
  ]);
  assert.equal(f.db.prepare("select count(*) n from people").get().n, 0);
  const pending = f.db.prepare("select * from mail_codes").get();
  assert.match(pending.verifier, /^[a-f0-9]{64}$/);
  assert.notEqual(pending.ticket, a.data.ticket);
  assert.notEqual(pending.address_key, addr);
  const first = await f.finish("signup", addr, a.data.ticket, code, {
    ...d,
    proof,
  });
  assert.equal(first.status, 200);
  assert.equal(first.data.emailVerified, true);
  assert.equal(first.data.recovery, undefined);
  assert.ok(first.cookie);
  assert.ok(!JSON.stringify(first.data).includes(addr));
  assert.equal(
    (await f.finish("signup", addr, a.data.ticket, code, { ...d, proof }))
      .status,
    400,
  );
  assert.equal(
    (await f.req("rotate", { username: d.username, proof }, first.cookie))
      .status,
    401,
  );
  assert.equal(
    (await f.req("login", { username: d.username, proof })).status,
    200,
  );
  f.set(false);
  f.env.EMAIL_AUTH = "on"; // A transport outage is not an explicit feature shutdown.
  assert.equal(
    (await f.req("loginEmail", { email: addr, password: pass })).status,
    200,
  );
  f.set(true);
  assert.equal(
    (await f.req("loginEmail", { email: addr, password: "Not the password" }))
      .status,
    401,
  );
  f.after(61_000);
  const reset = await f.start("reset", addr);
  assert.equal(reset.status, 200);
  const last = f.sent.at(-1);
  assert.equal(last.purpose, "reset");
  const rr = await f.finish("reset", addr, reset.data.ticket, last.code, {
    password: "A new secure password!",
  });
  assert.equal(rr.status, 200);
  assert.equal((await f.req("me", {}, first.cookie)).status, 401);
  assert.equal(
    (await f.req("loginEmail", { email: addr, password: pass })).status,
    401,
  );
  const logged = await f.req("loginEmail", {
    email: addr,
    password: "A new secure password!",
  });
  assert.equal(logged.status, 200);
  assert.equal((await f.req("me", {}, logged.cookie)).data.emailVerified, true);
  assert.equal(
    (await f.req("delete", { confirm: "SİL" }, logged.cookie)).status,
    200,
  );
  assert.equal(f.db.prepare("select count(*) n from account_mail").get().n, 0);
});
test("legacy upgrade keeps data and recovery until proof of mailbox; guest promotion keeps row and rotates cookie", async (t) => {
  const f = fixture(t, false),
    d = f.details(),
    proof = await f.proof(d.username);
  const legacy = await f.req("signup", { ...d, proof });
  assert.equal(legacy.status, 200);
  f.set(true);
  assert.equal(
    (await f.start("link", addr, { proof: "0".repeat(64) }, legacy.cookie))
      .status,
    401,
  );
  let a = await f.start("link", addr, { proof }, legacy.cookie);
  assert.equal(a.status, 200);
  const key = legacy.data.recovery;
  let rec = await f.req("recover", {
    username: d.username,
    proof,
    recovery: key,
  });
  assert.equal(rec.status, 200);
  const relog = await f.req("login", { username: d.username, proof });
  assert.equal(
    (
      await f.finish(
        "link",
        addr,
        a.data.ticket,
        f.sent[0].code,
        { proof },
        relog.cookie,
      )
    ).status,
    400,
  );
  f.after(61000);
  a = await f.start("link", addr, { proof }, relog.cookie);
  const ok = await f.finish(
    "link",
    addr,
    a.data.ticket,
    f.sent.at(-1).code,
    { proof },
    relog.cookie,
  );
  assert.equal(ok.status, 200);
  assert.equal(
    (
      await f.req("recover", {
        username: d.username,
        proof,
        recovery: rec.data.recovery,
      })
    ).status,
    401,
  );
  assert.equal((await f.req("me", {}, relog.cookie)).data.p.name, "Ada");
  const g = await f.req("guest", f.details());
  assert.equal(g.status, 200);
  const p = { ...g.data.p, answers: { "2-0": { x: 4 } } };
  const save = await f.req("save", { p, rev: g.data.rev }, g.cookie);
  assert.equal(save.status, 200);
  const guestOwner = f.db
    .prepare(
      "SELECT owner FROM people WHERE owner NOT IN (SELECT owner FROM credentials)",
    )
    .get().owner;
  const em = "two@examples.test",
    user = "guest_two";
  const a2 = await f.start("claim", em, { username: user }, g.cookie);
  assert.equal(a2.status, 200);
  const b = { username: user, proof: await f.proof(user) };
  const bad = await f.finish(
    "claim",
    em,
    a2.data.ticket,
    f.sent.at(-1).code,
    b,
    relog.cookie,
  );
  assert.notEqual(bad.status, 200);
  const converted = await f.finish(
    "claim",
    em,
    a2.data.ticket,
    f.sent.at(-1).code,
    b,
    g.cookie,
  );
  assert.equal(converted.status, 200);
  assert.notEqual(converted.cookie, g.cookie);
  assert.equal(converted.data.p.answers["2-0"].x, 4);
  assert.equal(converted.data.p.permissions.account, true);
  assert.equal(
    f.db.prepare("SELECT owner FROM credentials WHERE username=?").get(user)
      .owner,
    guestOwner,
  );
  assert.equal((await f.req("me", {}, g.cookie)).status, 401);
});
test("ten-minute window, wrong-code ceiling, resend limits, generic reset, unsupported intents and data minimization", async (t) => {
  const f = fixture(t),
    d = f.details(),
    proof = await f.proof(d.username);
  const a = await f.start("signup", addr, d),
    initial = f.sent[0].code;
  const nonexistent = await f.start("reset", "unregistered@example.test");
  assert.deepEqual(Object.keys(nonexistent.data), Object.keys(a.data));
  assert.equal(f.sent.length, 1);
  const cool = await f.start("signup", addr, d);
  assert.equal(cool.status, 200);
  assert.equal(f.sent.length, 1);
  for (let i = 0; i < 5; i++)
    assert.equal(
      (
        await f.finish(
          "signup",
          addr,
          a.data.ticket,
          initial === "000000" ? "111111" : "000000",
          { ...d, proof },
        )
      ).status,
      400,
    );
  assert.equal(
    (await f.finish("signup", addr, a.data.ticket, initial, { ...d, proof }))
      .status,
    400,
  );
  f.after(60000);
  const b = await f.start("signup", addr, d);
  f.after(600000);
  assert.equal(
    (
      await f.finish("signup", addr, b.data.ticket, f.sent.at(-1).code, {
        ...d,
        proof,
      })
    ).status,
    400,
  );
  assert.equal((await f.start("signup", "new@mailinator.com", d)).status, 400);
  assert.equal((await f.start("not-real", addr, d)).status, 400);
  assert.equal(
    (await f.start("signup", "two@example.test", { ...d, website: "filled" }))
      .status,
    400,
  );
  for (let i = 0; i < 20; i++)
    await f.start("reset", "synthetic" + i + "@example.test");
  assert.equal((await f.start("reset", "last@example.test")).status, 429);
  const all = f.db.prepare("select key from limits").all();
  assert.ok(all.every((x) => !x.key.includes("@") && !x.key.includes(ip)));
  assert.equal(
    normalizeMailbox("Example+tag@Outlook.com"),
    "example+tag@outlook.com",
  );
  assert.throws(() => normalizeMailbox("a\r\nbcc@example.test"));
});
test("0009 is additive on an already populated 0008 database and old releases can still read their original rows", (t) => {
  const store = open(":memory:");
  t.after(() => store.sqlite.close());
  const db = store.sqlite;
  const files = readdirSync("drizzle")
      .filter((f) => f.endsWith(".sql"))
      .sort(),
    apply = (f) =>
      db.exec(
        readFileSync("drizzle/" + f, "utf8").replaceAll(
          "--> statement-breakpoint",
          "",
        ),
      );
  files.filter((f) => f < "0009").forEach(apply);
  db.prepare("insert into people values(?,?,?,0,0,1,?)").run(
    "legacy-person",
    "legacy-owner",
    100,
    '{"name":"Test"}',
  );
  db.prepare("insert into credentials values(?,?,?,1)").run(
    "legacy-owner",
    "old_handle",
    "a".repeat(64) + "." + "b".repeat(64),
  );
  db.prepare("insert into sessions values(?,?,?)").run(
    "c".repeat(64),
    "legacy-owner",
    1000,
  );
  const before = ["people", "credentials", "sessions"].map((k) =>
    db.prepare("SELECT * FROM " + k).all(),
  );
  files.filter((f) => f >= "0009").forEach(apply);
  assert.deepEqual(
    ["people", "credentials", "sessions"].map((k) =>
      db.prepare("SELECT * FROM " + k).all(),
    ),
    before,
  );
  assert.equal(
    db.prepare("pragma integrity_check").get().integrity_check,
    "ok",
  );
  assert.equal(db.prepare("pragma foreign_key_check").all().length, 0);
});
test("one verification wins across concurrent requests, independent mailbox receives no original account details", async (t) => {
  const f = fixture(t),
    d = f.details(),
    proof = await f.proof(d.username);
  const a = await f.start("signup", addr, d);
  const code = f.sent.at(-1).code;
  const results = await Promise.all(
    [0, 1].map(() =>
      f.finish("signup", addr, a.data.ticket, code, { ...d, proof }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  assert.equal(f.db.prepare("select count(*) n from account_mail").get().n, 1);
  f.after(60_001);
  const other = "other-synthetic@example.test";
  const bogus = await f.finish("signup", other, a.data.ticket, code, {
    ...d,
    proof,
  });
  assert.equal(bogus.status, 400);
  const sendCount = f.sent.length;
  await f.start("signup", addr, { ...d, username: "other_name" });
  assert.equal(f.sent.length, sendCount);
  assert.equal(
    (await f.req("loginEmail", { email: other, password: pass })).status,
    401,
  );
});

test("an explicitly requested but unavailable transport fails closed for new credentials without breaking guests", async (t) => {
  const f = fixture(t, false);
  f.env.EMAIL_AUTH = "on";
  const d = f.details();
  const policy = (await f.req("policy")).data;
  assert.equal(policy.emailAuth, false);
  assert.equal(policy.emailPaused, true);
  assert.equal(
    (await f.req("signup", { ...d, proof: await f.proof(d.username) })).status,
    409,
  );
  assert.equal((await f.req("guest", d)).status, 200);
});
