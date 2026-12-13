import assert from "node:assert/strict";
import { derive } from "../core/password.mjs";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const origin = "http://127.0.0.1:8791";
const code =
  readFileSync(".dev.vars", "utf8")
    .match(/^PILOT_CODE=(.*)$/m)?.[1]
    ?.trim() || "";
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
  for (const c of [a, b]) {
    const username = "test" + randomUUID().slice(0, 8);
    const { salt } = await c.api("salt", { username });
    const proof = await derive(randomUUID(), salt);
    const form = {
      username,
      proof,
      code,
      name: "Deneme",
      age: 29,
      consent: true,
    };
    assert.equal((await c.api("config")).code, !!code);
    if (code) await c.api("signup", { ...form, code: "invalid" }, 403);
    await c.api("signup", { ...form, age: 17 }, 400);
    await c.api("signup", form);
    c.created = true;
    await c.api("logout");
    await c.api("me", {}, 401);
    await c.api("login", { username, proof: "0".repeat(64) }, 401);
    const { p } = await c.api("login", { username, proof });
    assert.equal(p.visible, false);
    p.visible = true;
    p.city = "İzmit";
    p.answers = { "2-0": { x: 1 }, "0-0": { x: 4 } };
    await c.api("save", { p, rev: 1, share: true });
    assert.equal((await c.api("me")).p.answers["0-0"].x, 4);
  }
  console.log("PASS signup with age, session, login, logout, profile save");
  const id = (await a.api("discover")).cards[0].id;
  const other = (await b.api("discover")).cards[0].id;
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
  await a.api("block", { id });
  await b.api("messages", { id: other }, 403);
  console.log(
    "PASS mutual match, WebSocket notification, incremental chat, block",
  );
  g = client();
  const { p: gp } = await g.api("guest", {
    code,
    name: "Misafir",
    age: 31,
    consent: true,
  });
  g.created = true;
  assert.equal((await g.api("me")).username, null);
  await g.api("save", {
    p: { ...gp, city: "İzmit", answers: { "2-0": { x: 1 } }, visible: true },
    rev: 1,
    share: true,
  });
  assert.ok((await g.api("discover")).cards.length >= 2);
  const gname = "test" + randomUUID().slice(0, 8);
  const { salt: gsalt } = await g.api("salt", { username: gname });
  const gproof = await derive(randomUUID(), gsalt);
  await g.api("claim", { username: gname, proof: gproof });
  await g.api("claim", { username: gname, proof: gproof }, 409);
  await g.api("logout");
  const back = await g.api("login", { username: gname, proof: gproof });
  assert.equal(back.p.city, "İzmit");
  console.log("PASS cookie guest, discovery, claim into account, login");
} finally {
  ws?.close();
  for (const c of [a, b, g ?? {}])
    if (c.created && c.cookie().length > 25) {
      await c.api("delete", { confirm: "SİL" });
      await c.api("me", {}, 401);
    }
}
