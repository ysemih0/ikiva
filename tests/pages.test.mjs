import test from "node:test";
import assert from "node:assert/strict";
import gateway from "../pages/gateway.mjs";
const base = "https://ikiva.pages.dev";
const env = { PILOT: { fetch: (r) => r }, ASSETS: { fetch: () => "static" } };
test("Pages forwards original host, cookie, origin and upgrade only on the expected routes", async () => {
  for (const path of ["/api", "/live"]) {
    const req = new Request(base + path, {
      headers: { Origin: base, Cookie: "test=local", Upgrade: "websocket" },
    });
    assert.equal(await gateway.fetch(req, env), req);
    assert.equal((await gateway.fetch(req, {})).status, 403);
    const cross = new Request(base + path, {
      headers: { Origin: "https://other.example" },
    });
    assert.equal((await gateway.fetch(cross, env)).status, 403);
    const preview = "https://preview.ikiva.pages.dev";
    assert.equal(
      (
        await gateway.fetch(
          new Request(preview + path, { headers: { Origin: preview } }),
          env,
        )
      ).status,
      403,
    );
  }
  assert.equal(
    await gateway.fetch(new Request(base + "/bilim"), env),
    "static",
  );
});
