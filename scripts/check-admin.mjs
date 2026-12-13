import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { notice } from "../core/access.mjs";
const origin = "http://127.0.0.1:8791",
  setup = process.env.QA_NONCE;
const fingerprint = createHash("sha256").update(setup).digest("hex");
let cookie = "";
async function api(op, data = {}, expected = 200) {
  const r = await fetch(origin + "/api", {
    method: "POST",
    headers: {
      cookie,
      origin,
      "content-type": "application/json",
      "x-ikiva": "1",
    },
    body: JSON.stringify({ op, ...data }),
  });
  const x = await r.json();
  assert.equal(r.status, expected, op + " " + x.error);
  if (r.headers.has("set-cookie"))
    cookie = r.headers.get("set-cookie").split(";")[0];
  return x;
}
const info = () => api("setupStatus", { fingerprint });
assert.equal((await info()).approved, true);
const form = {
  notice,
  adult: true,
  informed: true,
  consent: true,
  setup,
  username: "test" + randomBytes(5).toString("hex"),
  proof: randomBytes(32).toString("hex"),
};
await api("signup", { ...form, setup: "0".repeat(64) }, 403);
assert.equal((await api("signup", form)).admin, true);
assert.equal((await info()).registered, true);
await api("signup", { ...form, username: "secondadmin" }, 409);
await api("logout");
assert.equal((await api("login", form)).admin, true);
await api("moderate");
await api("discover", {}, 403);
const adminCookie = cookie;
const { invitation } = await api("issueEnrollment");
cookie = "";
await api("issueEnrollment", {}, 401);
const { challenge, invited } = await api("policy", { invitation });
assert.equal(invited, true);
assert.equal(
  (await api("policy", { invitation: invitation + "1" })).invited,
  false,
);
await new Promise((resolve) => setTimeout(resolve, 1650));
const member = {
  ...form,
  setup: undefined,
  invitation,
  challenge,
  trial: true,
  name: "Deneme",
  birth: "1990-01-01",
};
await api("signup", { ...member, trial: false }, 400);
await api("signup", member, 409);
assert.equal((await api("policy", { invitation })).invited, true);
const result = await api("signup", { ...member, username: "trialtest" });
assert.equal(result.admin, false);
assert.equal(result.p.trial, true);
await api("issueEnrollment", {}, 403);
await api("signup", { ...member, username: "againtrial" }, 403);
await api("delete", { confirm: "SİL" });
assert.equal((await api("policy", { invitation })).invited, false);
cookie = adminCookie;
await api("delete", { confirm: "SİL" });
console.log(
  "PASS enrollment permission, conflict rollback, one use, denial after deletion",
);
console.log(
  "PASS signed admin enrollment, replay denial, login, moderation, social separation",
);
