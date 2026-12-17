// İkiva on a single Linux host: the unchanged Worker (worker/index.mjs) behind Caddy.
// Caddy terminates TLS, serves dist/ and proxies /api and /live here on 127.0.0.1.
import http from "node:http";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { WebSocketServer } from "ws";
import { open } from "./d1.mjs";
import { createEmailAuth } from "./email-auth.mjs";
import { createMailTransport } from "./mail-transport.mjs";
import { limiter } from "./limits.mjs";
import { timingSafeEqual } from "node:crypto";
register("./loader.mjs", import.meta.url);
// Workers-only extension used by the Worker for constant-time comparison.
if (!crypto.subtle.timingSafeEqual)
  crypto.subtle.timingSafeEqual = (a, b) =>
    a.byteLength === b.byteLength && timingSafeEqual(a, b);
const { default: worker } = await import("../worker/index.mjs");
const { sweep } = await import("../core/service.mjs");

const port = Number(process.env.PORT || 8787);
const limits = Object.fromEntries(
  JSON.parse(
    readFileSync(new URL("../wrangler.json", import.meta.url)),
  ).ratelimits.map(
    // RATE_LIMITS=off exists only for local scripted checks that create many accounts.
    (r) => [
      r.name,
      process.env.RATE_LIMITS === "off"
        ? { limit: async () => ({ success: true }) }
        : limiter(r.simple.limit, r.simple.period),
    ],
  ),
);

// One socket hub replaces the Room Durable Object: a socket only ever receives "refresh".
const sockets = new Map();
const ROOM = {
  idFromName: (name) => name,
  get: (id) => ({
    fetch: async () =>
      new Response(null, { status: 200, headers: { "x-ikiva-live": id } }),
    ping: async () => {
      for (const ws of sockets.get(id) || [])
        try {
          ws.send("refresh");
        } catch {}
    },
  }),
};

export const env = {
  ...Object.fromEntries(
    [
      "AUTH_PEPPER",
      "MODERATOR_HASH",
      "MODERATOR_ID",
      "REGISTRATION",
      "CONTROLLER",
      "CONTROLLER_ADDRESS",
      "CONTACT",
      "QA_ONLY",
      "EMAIL_AUTH",
    ]
      .filter((k) => process.env[k] !== undefined)
      .map((k) => [k, process.env[k]]),
  ),
  DB: open(process.env.DB_FILE || "/var/lib/ikiva/ikiva.db"),
  ROOM,
  ...limits,
};
if (env.AUTH_PEPPER?.length >= 32)
  env.MAIL_ACCOUNT = createEmailAuth(
    env.DB.sqlite,
    env.AUTH_PEPPER,
    createMailTransport(process.env),
  );
const ctx = { waitUntil: (p) => p?.catch?.(() => {}) };

// Only Caddy talks to this port, so its X-Real-IP is trusted and any client copy is overwritten.
function toRequest(req, body) {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers))
    if (v !== undefined && k !== "cf-connecting-ip")
      headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  headers.set("CF-Connecting-IP", req.headers["x-real-ip"] || "local");
  const proto = process.env.PUBLIC_SCHEME || "https";
  return new Request(proto + "://" + req.headers.host + req.url, {
    method: req.method,
    headers,
    body,
  });
}

// Local test only: production static files come from Caddy, never from this process.
const statics = process.env.STATIC_DIR;
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain",
};
const server = http.createServer(async (req, res) => {
  try {
    if (req.url === "/healthz") {
      env.DB.sqlite.prepare("SELECT 1").get();
      res.writeHead(200, { "content-type": "text/plain" });
      return res.end("ok");
    }
    if (
      statics &&
      req.method === "GET" &&
      !req.url.startsWith("/api") &&
      !req.url.startsWith("/live")
    ) {
      const { join, extname } = await import("node:path");
      const path = req.url.split("?")[0];
      let file = join(statics, path === "/" ? "index.html" : path);
      try {
        const data = readFileSync(file);
        res.writeHead(200, {
          "content-type": types[extname(file)] || "application/octet-stream",
        });
        return res.end(data);
      } catch {
        // Caddy ile aynı sıra: dosya, dil sayfası (/en → en.html), uygulama kabuğu.
        let page;
        try {
          page = readFileSync(
            join(statics, path.replace(/\/+$/, "") + ".html"),
          );
        } catch {
          page = readFileSync(join(statics, "index.html"));
        }
        res.writeHead(200, { "content-type": types[".html"] });
        return res.end(page);
      }
    }
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > 460000) {
        res.writeHead(413, { "content-type": "application/json" });
        return res.end('{"error":"Fotoğraf çok büyük."}');
      }
      chunks.push(c);
    }
    const body =
      req.method === "GET" || req.method === "HEAD"
        ? undefined
        : Buffer.concat(chunks);
    const out = await worker.fetch(toRequest(req, body), env, ctx);
    const headers = {};
    out.headers.forEach((v, k) => {
      if (k !== "set-cookie") headers[k] = v;
    });
    const cookies = out.headers.getSetCookie();
    if (cookies.length) headers["set-cookie"] = cookies;
    res.writeHead(out.status, headers);
    res.end(Buffer.from(await out.arrayBuffer()));
  } catch (e) {
    console.error("request failed", e?.name);
    if (!res.headersSent)
      res.writeHead(500, { "content-type": "application/json" });
    res.end('{"error":"İşlem tamamlanamadı. Tekrar dene."}');
  }
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
server.on("upgrade", async (req, socket, head) => {
  try {
    const out = await worker.fetch(toRequest(req), env, ctx);
    const owner = out.headers.get("x-ikiva-live");
    if (!owner) {
      socket.end(
        `HTTP/1.1 ${out.status} Rejected\r\nConnection: close\r\n\r\n`,
      );
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      let set = sockets.get(owner);
      if (!set) sockets.set(owner, (set = new Set()));
      set.add(ws);
      ws.alive = true;
      ws.on("pong", () => (ws.alive = true));
      ws.on("message", () => ws.close(1008, "Read-only"));
      ws.on("close", () => {
        set.delete(ws);
        if (!set.size) sockets.delete(owner);
      });
    });
  } catch {
    socket.destroy();
  }
});
// Drop sockets that stopped answering so the hub does not grow.
setInterval(() => {
  for (const set of sockets.values())
    for (const ws of set) {
      if (!ws.alive) ws.terminate();
      ws.alive = false;
      ws.ping();
    }
}, 30000).unref();

// The daily guest sweep that the Cloudflare cron ran at 03:17 UTC.
function daily() {
  const now = new Date();
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 3, 17),
  );
  if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
  setTimeout(async () => {
    try {
      env.MAIL_ACCOUNT?.prune(Date.now());
      console.log("sweep removed", await sweep(env.DB));
    } catch (e) {
      console.error("sweep failed", e?.name);
    }
    daily();
  }, next - now).unref();
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  daily();
  server.listen(port, "127.0.0.1", () =>
    console.log("ikiva listening on 127.0.0.1:" + port),
  );
  for (const sig of ["SIGTERM", "SIGINT"])
    process.on(sig, () => {
      server.close();
      for (const set of sockets.values())
        for (const ws of set) ws.close(1001, "");
      env.DB.sqlite.close();
      process.exit(0);
    });
}
export { server };
