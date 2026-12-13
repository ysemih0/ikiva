import { route, trialLink } from "../core/routes.mjs";
import test from "node:test";
import assert from "node:assert/strict";
const base = "https://ikiva.pages.dev";
test("management deep links", () => {
  for (const p of ["/yonetim", "/yonetim/", "/?yonetim=1", "/#yonetim"])
    assert.ok(route(new URL(p, base)).admin);
  assert.equal(route(new URL("/yonetimx", base)).admin, false);
});
test("only own registration link", () => {
  const path =
    "/kayit#uyelik=1797161140123." + "a".repeat(64) + "." + "b".repeat(64);
  assert.equal(trialLink(base + path, base), path);
  assert.equal(trialLink("https://example.org" + path, base), null);
  assert.equal(trialLink(base + path + "a", base), null);
});
