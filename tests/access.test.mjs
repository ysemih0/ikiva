import test from "node:test";
import assert from "node:assert/strict";
import { policy, accepts, notice, parseVerifier } from "../core/access.mjs";
test("Üretim koşulları ve yerel ayrım", () => {
  const url = "https://ikiva.pages.dev",
    env = {
      REGISTRATION: "open",
      AUTH_PEPPER: "x".repeat(64),
      MODERATOR_HASH: "a".repeat(64),
    };
  assert.equal(policy(env, url).open, true);
  assert.equal(policy(env, "https://ikiva.com.tr").open, true);
  assert.equal(policy({}, "https://ikiva.com.tr").open, false);
  assert.equal(policy(env, "https://ikiva.com.tr.example").open, false);
  assert.equal(policy({ ...env, REGISTRATION: "closed" }, url).open, false);
  assert.equal(policy(env, "https://preview.ikiva.pages.dev").open, false);
  assert.equal(policy(env, "https://other.workers.dev").open, false);
  assert.equal(policy({}, url).open, false);
  for (const k of Object.keys(env))
    assert.equal(policy({ ...env, [k]: "" }, url).open, false);
  assert.equal(policy({}, "http://127.0.0.1:8791").open, true);
  assert.equal(policy({}, "https://127.0.0.1:8791").open, false);
});
test("Aydınlatma, yaş, ayrı kayıt ve yerel aktarım", () => {
  const b = { notice, adult: true, informed: true, consent: true };
  assert.ok(accepts(b));
  for (const k of Object.keys(b)) assert.ok(!accepts({ ...b, [k]: false }));
  assert.ok(!accepts({ ...b, transfer: {} }));
  assert.ok(accepts({ ...b, transfer: {}, importConsent: true }));
});
test("Eski doğrulayıcı kurtarma anahtarı sayılmaz", () => {
  const key = "a".repeat(64);
  assert.equal(parseVerifier(key).recovery, null);
  assert.equal(parseVerifier(key + "." + key).recovery, key);
});
