import assert from "node:assert/strict";
import { derive } from "../core/password.mjs";
import { notice } from "../core/access.mjs";
import { randomUUID } from "node:crypto";
// Default: empty local D1. CHECK_ORIGIN=https://ikiva.com.tr runs the same flow against the
// live site with throwaway accounts that are deleted at the end; it only touches its own users.
const origin = process.env.CHECK_ORIGIN || "http://127.0.0.1:8791";
// The live site keeps its per-IP login and sign-up limits, so wait a window between sections.
const pause = () =>
  process.env.CHECK_ORIGIN
    ? new Promise((resolve) => setTimeout(resolve, 61000))
    : null;
const tag = randomUUID()
  .replace(/[^a-f]/g, "")
  .slice(0, 6);
function client() {
  let cookie = "";
  async function api(op, data = {}, expected = 200) {
    const r = await fetch(origin + "/api", {
      method: "POST",
      headers: {
        origin,
        cookie,
        "x-ikiva": "1",
        "content-type": "application/json",
      },
      body: JSON.stringify({ op, ...data }),
    });
    const v = await r.json();
    assert.equal(r.status, expected, op + " " + (v.error ?? r.status));
    if (r.headers.has("set-cookie")) {
      const str = r.headers.get("set-cookie");
      assert.match(str, /HttpOnly/);
      cookie = str.split(";")[0];
    }
    return v;
  }
  return { api, cookie: () => cookie };
}
const a = client(),
  b = client();
let ws, g;
try {
  await a.api("me", {}, 401);
  const { challenge } = await a.api("policy");
  await new Promise((resolve) => setTimeout(resolve, 1650));
  for (const c of [a, b]) {
    const username = "test" + randomUUID().slice(0, 8);
    const { salt } = await c.api("salt", { username });
    const proof = await derive(randomUUID(), salt);
    const form = {
      username,
      proof,
      challenge,
      adult: true,
      informed: true,
      notice,
      name: "Deneme " + tag + (c === a ? "a" : "b"),
      age: 29,
      terms: true,
    };
    if (c === a) await c.api("signup", { ...form, informed: false }, 400);
    if (c === a) await c.api("signup", { ...form, terms: false }, 400);
    if (c === a)
      await c.api("signup", { ...form, challenge: [1, "0".repeat(64)] }, 400);
    if (c === a) await c.api("signup", { ...form, age: 17 }, 400);
    const registered = await c.api("signup", form);
    Object.assign(c, { username, proof, recovery: registered.recovery });
    assert.match(c.recovery, /^[0-9a-f]{64}$/);
    c.created = true;
    await c.api("logout");
    await c.api("me", {}, 401);
    if (c === a) await c.api("login", { username, proof: "0".repeat(64) }, 401);
    const { p } = await c.api("login", { username, proof });
    assert.equal(p.visible, false);
    p.visible = true;
    p.city = "İzmit";
    p.answers = { "2-0": { x: 1 }, "0-0": { x: 4 } };
    await c.api("save", { p, rev: 1, share: true });
    assert.equal((await c.api("me")).p.answers["0-0"].x, 4);
  }
  console.log(
    "PASS consent and code-free signup, session, login, logout, profile save",
  );
  const find = async (c, name) => {
    for (let cursor, i = 0; i < 10; i++) {
      const r = await c.api("discover", cursor ? { after: cursor } : {});
      const card = r.cards.find((x) => x.name === name);
      if (card) return card.id;
      if (!r.after) break;
      cursor = r.after;
    }
    throw Error("Test kartı bulunamadı: " + name);
  };
  const id = await find(a, "Deneme " + tag + "b");
  const other = await find(b, "Deneme " + tag + "a");
  await a.api("like", { id });
  await a.api("send", { id, body: "deneme" }, 403);
  await b.api("like", { id: other });
  const { default: Wire } = await import("ws");
  ws = new Wire(origin.replace("http", "ws") + "/live", {
    headers: { origin, cookie: b.cookie() },
  });
  await new Promise((resolve, reject) => {
    ws.once("open", resolve);
    ws.once("error", reject);
  });
  let event = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Socket timeout")), 4000);
    ws.once("message", (msg) => {
      clearTimeout(timer);
      resolve(String(msg));
    });
  });
  await a.api("send", { id, body: "selam" });
  assert.equal(await event, "refresh");
  const rows = (await b.api("messages", { id: other })).messages;
  assert.equal(rows[0].body, "selam");
  assert.deepEqual(
    (await b.api("messages", { id: other, since: rows[0].id })).messages,
    [],
  );
  await a.api("moderate", {}, 403);
  await a.api("report", { id, reason: "Deneme raporu" });
  await a.api("block", { id });
  await b.api("messages", { id: other }, 403);
  console.log(
    "PASS mutual match, WebSocket notification, incremental chat, block",
  );
  ws.close();
  await pause();
  const reset = client(),
    username = a.username,
    proof = await derive(
      randomUUID(),
      (await reset.api("salt", { username })).salt,
    );
  const form = { username, proof, recovery: a.recovery };
  await reset.api("recover", { ...form, recovery: "0".repeat(64) }, 401);
  const next = await reset.api("recover", form);
  assert.notEqual(next.recovery, a.recovery);
  await reset.api("recover", form, 401);
  await a.api("me", {}, 401);
  await a.api("login", { username, proof: a.proof }, 401);
  await a.api("login", { username, proof });
  const rotated = await a.api("rotate", { username, proof });
  assert.notEqual(rotated.recovery, next.recovery);
  await a.api("me", {}, 401);
  await a.api("login", { username, proof });
  console.log("PASS recovery, replay denial, session revocation, key rotation");
  await pause();
  g = client();
  const { challenge: gc } = await g.api("policy");
  await new Promise((resolve) => setTimeout(resolve, 1650));
  const consent = {
    challenge: gc,
    adult: true,
    informed: true,
    notice,
    terms: true,
  };
  await g.api("guest", { ...consent, name: "Misafir", age: 17 }, 400);
  await g.api(
    "guest",
    { ...consent, informed: false, name: "Misafir", age: 31 },
    400,
  );
  await g.api(
    "guest",
    { ...consent, terms: false, name: "Misafir", age: 31 },
    400,
  );
  const { p: gp } = await g.api("guest", {
    ...consent,
    name: "Misafir",
    age: 31,
  });
  g.created = true;
  assert.equal((await g.api("me")).username, null);
  await g.api("save", {
    p: { ...gp, city: "İzmit", answers: { "2-0": { x: 1 } }, visible: true },
    rev: 1,
    share: true,
  });
  assert.ok((await g.api("discover")).cards.length >= 1);
  const gname = "test" + randomUUID().slice(0, 8);
  const { salt: gsalt } = await g.api("salt", { username: gname });
  const gproof = await derive(randomUUID(), gsalt);
  // Hesaba çevirme sözleşmeye dayanır, ayrıca izin kutusu istemez.
  const claimed = await g.api("claim", { username: gname, proof: gproof });
  assert.match(claimed.recovery, /^[0-9a-f]{64}$/);
  await g.api("claim", { username: gname, proof: gproof }, 409);
  await g.api("logout");
  const back = await g.api("login", { username: gname, proof: gproof });
  assert.equal(back.p.city, "İzmit");
  console.log(
    "PASS cookie guest with consent, discovery, claim with recovery key, login",
  );
} finally {
  ws?.close();
  for (const c of [a, b, g ?? {}])
    if (c.created && c.cookie().length > 25) {
      await c.api("delete", { confirm: "SİL" });
      await c.api("me", {}, 401);
    }
}
