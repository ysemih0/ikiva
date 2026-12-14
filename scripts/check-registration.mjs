import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { Miniflare, convertV4MiniflareOptions } = createRequire(
  require.resolve("wrangler"),
)("miniflare");
const config = JSON.parse(readFileSync("wrangler.json"));
const random = () => randomBytes(32).toString("hex");
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: "worker-dist/index.js",
    compatibilityDate: config.compatibility_date,
    bindings: {
      REGISTRATION: "open",
      AUTH_PEPPER: random(),
      MODERATOR_HASH: random(),
    },
    ratelimits: Object.fromEntries(
      config.ratelimits.map(({ name, ...limit }) => [name, limit]),
    ),
    d1Databases: ["DB"],
  }),
);
try {
  const db = await mf.getD1Database("DB");
  for (const file of readdirSync("drizzle")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    for (const statement of readFileSync("drizzle/" + file, "utf8")
      .split("--> statement-breakpoint")
      .filter((s) => s.trim()))
      await db.prepare(statement).run();
  }
  let origin = "https://ikiva.pages.dev";
  async function api(op, data, expected) {
    const r = await mf.dispatchFetch(origin + "/api", {
      method: "POST",
      headers: { origin, "x-ikiva": "1", "content-type": "application/json" },
      body: JSON.stringify({ op, ...data }),
    });
    const value = await r.json();
    assert.equal(r.status, expected, value.error);
    return value;
  }
  const { open, test, notice, challenge } = await api("policy", {}, 200);
  assert.equal(open, true);
  assert.equal(test, false);
  await new Promise((resolve) => setTimeout(resolve, 1700));
  const form = {
    username: "example_test",
    proof: random(),
    notice,
    challenge,
    consent: true,
    adult: true,
    informed: true,
    name: "Test",
    birth: "1990-01-01",
  };
  await api("signup", { ...form, birth: "2020-01-01" }, 400);
  const result = await api("signup", form, 200);
  assert.equal(result.admin, false);
  assert.equal(result.p.visible, false);
  assert.equal(result.p.permissions.notice, notice);
  origin = "https://ikiva.com.tr";
  assert.equal((await api("policy", {}, 200)).open, true);
  const login = await api(
    "login",
    { username: form.username, proof: form.proof },
    200,
  );
  assert.equal(login.p.name, result.p.name);
  assert.equal(login.username, form.username);
  console.log(
    "PASS isolated public signup, disclosure, age, roles, visibility",
  );
} finally {
  await mf.dispose();
}
