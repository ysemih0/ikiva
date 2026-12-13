import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
test("Yönetici kurulumu ilk çizimde eksiksiz açılır", async () => {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { Setup } = await vite.ssrLoadModule("/app/access.jsx");
    assert.match(renderToString(createElement(Setup)), /Yönetici kurulumu/);
  } finally {
    await vite.close();
  }
});
