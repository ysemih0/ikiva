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

import { canonicalUrl } from "../core/routes.mjs";
test("www yalnızca köke gider, eski oturum adresi ve davet korunur", () => {
  for (const path of [
    "/",
    "/yonetim",
    "/kayit?a=1#davet=test",
    "//example.org/",
  ]) {
    assert.equal(
      canonicalUrl(new URL("https://www.ikiva.com.tr" + path)),
      "https://ikiva.com.tr" + path,
    );
  }
  for (const origin of [
    base,
    "https://ikiva.com.tr",
    "https://www.ikiva.com.tr.example",
  ])
    assert.equal(canonicalUrl(new URL(origin)), null);
});
