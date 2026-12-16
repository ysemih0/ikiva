import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { handover, HANDOVER_UNTIL } from "../worker/handover.mjs";

const env = { AUTH_PEPPER: "p".repeat(40), CONTROLLER: "Ad", CONTACT: "a@b.c" };
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const spki = publicKey.export({ type: "spki", format: "der" });
const pin = crypto.createHash("sha256").update(spki).digest("hex");
const body = { op: "handover", spki: spki.toString("base64") };
const now = HANDOVER_UNTIL - 1000;

test("handover encrypts only to the pinned key", async () => {
  const r = await handover(env, body, now, pin);
  const aes = crypto.privateDecrypt(
    {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: "sha256",
    },
    Buffer.from(r.key, "base64"),
  );
  const data = Buffer.from(r.data, "base64");
  const d = crypto.createDecipheriv(
    "aes-256-gcm",
    aes,
    Buffer.from(r.iv, "base64"),
  );
  d.setAuthTag(data.subarray(-16));
  const v = JSON.parse(
    Buffer.concat([d.update(data.subarray(0, -16)), d.final()]),
  );
  assert.equal(v.AUTH_PEPPER, env.AUTH_PEPPER);
  assert.equal(v.CONTACT, env.CONTACT);
  assert.ok(!JSON.stringify(r).includes(env.AUTH_PEPPER));
});

test("handover refuses other keys, expiry and missing pin", async () => {
  const other = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
  }).publicKey;
  const o = {
    op: "handover",
    spki: other.export({ type: "spki", format: "der" }).toString("base64"),
  };
  assert.equal(await handover(env, o, now, pin), null);
  assert.equal(await handover(env, body, HANDOVER_UNTIL, pin), null);
  assert.equal(await handover(env, body, now, ""), null);
  assert.equal(await handover(env, body, now), null);
});
