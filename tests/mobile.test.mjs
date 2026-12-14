import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("Mobile entry uses the root origin and ships correctly sized home screen icons", () => {
  const html = readFileSync("index.html", "utf8");
  assert.match(html, /width=device-width/);
  assert.doesNotMatch(html, /user-scalable=no/);
  const manifestPath = html.match(/rel="manifest" href="([^"]+)"/)[1];
  const manifest = JSON.parse(readFileSync("public" + manifestPath, "utf8"));
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.display, "standalone");
  const apple = html.match(/rel="apple-touch-icon" href="([^"]+)"/)[1];
  for (const { src, sizes } of [
    ...manifest.icons,
    { src: apple, sizes: "180x180" },
  ]) {
    const png = readFileSync("public" + src);
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.equal(png.readUInt32BE(16) + "x" + png.readUInt32BE(20), sizes);
  }
});
