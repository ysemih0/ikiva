import { DurableObject } from "cloudflare:workers";
import { check, initialProfile, service } from "../core/service.mjs";
const encoder = new TextEncoder();
const bytes = (s) => encoder.encode(s);
const toHex = (buf) =>
  Array.from(new Uint8Array(buf), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
const digest = async (s) =>
  toHex(await crypto.subtle.digest("SHA-256", bytes(s)));
async function sign(secret, text) {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, bytes(text)));
}
const same = (a, b) => crypto.subtle.timingSafeEqual(bytes(a), bytes(b));
// Sessions slide: an active browser keeps its session, an abandoned guest expires with it.
const ttl = 30 * 86400;
const respond = (value, status = 200, token) => {
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  };
  if (token !== undefined)
    headers["Set-Cookie"] =
      "__Host-ikiva=" +
      token +
      "; Secure; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
      (token ? ttl : 0);
  return Response.json(value, { status, headers });
};
const random = () => toHex(crypto.getRandomValues(new Uint8Array(32)));
const room = (env, key) => env.ROOM.get(env.ROOM.idFromName(key));
// A socket only gets an invalidation signal. Fetching the new rows requires a live session and a mutual match.
export class Room extends DurableObject {
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket")
      return new Response(null, { status: 400 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  async ping() {
    for (const ws of this.ctx.getWebSockets())
      try {
        ws.send("refresh");
      } catch {}
  }
  webSocketMessage(ws) {
    ws.close(1008, "Read-only");
  }
  webSocketClose(ws, code) {
    ws.close(code === 1000 ? 1000 : 1001, "");
  }
}
async function limit(binding, key) {
  check(
    (await binding.limit({ key })).success,
    "Çok fazla istek. Bir dakika bekle.",
    429,
  );
}
async function handle(req, env, ctx) {
  const now = Date.now(),
    url = new URL(req.url),
    live = url.pathname === "/live";
  check(req.headers.get("Origin") === url.origin);
  check(
    live
      ? req.method === "GET" && req.headers.get("Upgrade") === "websocket"
      : url.pathname === "/api" &&
          req.method === "POST" &&
          req.headers.get("x-ikiva") === "1" &&
          req.headers.get("content-type") === "application/json",
  );
  const sql = (q, ...args) => env.DB.prepare(q).bind(...args);
  const ip = req.headers.get("CF-Connecting-IP") || "local";
  await limit(env.REQUESTS, ip);
  // Only a reveal photo may be large. Everything else keeps the small body limit.
  check(
    Number(req.headers.get("content-length") || 0) <= 450000,
    "Fotoğraf çok büyük.",
    413,
  );
  const raw = live ? "{}" : await req.text();
  check(raw.length <= 420000, "Fotoğraf çok büyük.", 413);
  const b = JSON.parse(raw);
  check(typeof b?.op === "string" || live, "İstek hatalı.", 400);
  check(b.op === "photo" || raw.length <= 24000, "İstek büyük.", 413);
  const token = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-ikiva=([a-f0-9]{64})(?:;|$)/)?.[1];
  const hash = token ? await digest(token) : null;
  if (b.op === "logout") {
    if (hash) await sql("DELETE FROM sessions WHERE digest=?", hash).run();
    return respond({}, 200, "");
  }
  // PILOT_CODE is optional. While the secret exists, new profiles need it. Removing it opens sign-up.
  if (b.op === "config") return respond({ code: !!env.PILOT_CODE });
  const gate = async () =>
    check(
      !env.PILOT_CODE ||
        (env.PILOT_CODE.length >= 16 &&
          same(await digest(env.PILOT_CODE), await digest(String(b.code)))),
      "Davet kodunu kontrol et.",
    );
  const username = () => {
    const user = String(b.username || "")
      .trim()
      .toLowerCase();
    check(
      /^[a-z0-9_]{4,26}$/.test(user),
      "Kullanıcı adı 4–26 karakter olmalı. İngilizce harf, rakam ve alt çizgi kullan.",
      400,
    );
    return user;
  };
  const verify = async (user) => {
    check(
      typeof b.proof === "string" && /^[a-f0-9]{64}$/.test(b.proof),
      "Bilgileri kontrol et.",
      400,
    );
    return sign(env.AUTH_PEPPER, "account:" + user + ":" + b.proof);
  };
  if (["salt", "signup", "login", "guest", "claim"].includes(b.op))
    check(
      env.AUTH_PEPPER?.length >= 32,
      "Hesap erişimi yapılandırılmadı.",
      503,
    );
  if (b.op === "salt")
    return respond({
      salt: await sign(env.AUTH_PEPPER, "salt:" + username()),
    });
  if (["signup", "login", "guest"].includes(b.op)) {
    const user = b.op === "guest" ? null : username();
    await limit(env.LOGIN, "ip:" + ip);
    if (user) await limit(env.LOGIN, "account:" + (await digest(user)));
    const verifier = user ? await verify(user) : null;
    const session = random(),
      key = await digest(session);
    let owner = crypto.randomUUID(),
      p,
      rev,
      hidden = false;
    const tasks = [sql("DELETE FROM sessions WHERE expires<=?", now)];
    if (b.op === "login") {
      const row = await sql(
        "SELECT p.owner,p.data,p.hidden,p.rev,c.verifier FROM credentials c JOIN people p ON c.owner=p.owner WHERE c.username=?",
        user,
      ).first();
      check(
        same(verifier, row?.verifier || "0".repeat(64)) && row,
        "Kullanıcı adı veya şifre yanlış.",
        401,
      );
      owner = row.owner;
      p = JSON.parse(row.data);
      rev = row.rev;
      hidden = !!row.hidden;
      tasks.push(
        sql(
          "DELETE FROM sessions WHERE owner=? AND digest NOT IN (SELECT digest FROM sessions WHERE owner=? ORDER BY expires DESC LIMIT 3)",
          owner,
          owner,
        ),
      );
    } else {
      await gate();
      // A guest profile lives only as long as its cookie. Abandoned ones are removed with their chats.
      const hour = Math.floor(now / 3600000);
      const made = await sql(
        "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits",
        "new:" + (await digest(ip)) + ":" + hour,
        now + 7200000,
      ).first();
      check(
        made.hits <= 60,
        "Bu ağdan çok fazla profil açıldı. Biraz sonra dene.",
        429,
      );
      p = initialProfile(b, now);
      rev = 1;
      tasks.push(
        sql(
          "DELETE FROM people WHERE id IN (SELECT p.id FROM people p WHERE p.created<? AND NOT EXISTS(SELECT 1 FROM credentials c WHERE c.owner=p.owner) AND NOT EXISTS(SELECT 1 FROM sessions s WHERE s.owner=p.owner AND s.expires>?) LIMIT 50)",
          now - 3600000,
          now,
        ),
        sql(
          "INSERT INTO people VALUES(?,?,?,0,0,1,?)",
          crypto.randomUUID(),
          owner,
          now,
          JSON.stringify(p),
        ),
      );
      if (user)
        tasks.push(
          sql("INSERT INTO credentials VALUES(?,?,?,1)", owner, user, verifier),
        );
    }
    tasks.push(
      sql("INSERT INTO sessions VALUES(?,?,?)", key, owner, now + ttl * 1000),
    );
    try {
      await env.DB.batch(tasks);
    } catch (e) {
      if (String(e).includes("credentials.username"))
        return respond({ error: "Bu kullanıcı adı alınmış." }, 409);
      throw e;
    }
    return respond(
      {
        p,
        rev,
        hidden,
        username: user,
        admin: owner === env.MODERATOR_ID,
      },
      200,
      session,
    );
  }
  check(hash, "Lütfen giriş yap.", 401);
  const session = await sql(
    "SELECT s.owner,s.expires,p.id,p.hidden,c.username FROM sessions s JOIN people p ON p.owner=s.owner LEFT JOIN credentials c ON c.owner=s.owner WHERE s.digest=? AND s.expires>?",
    hash,
    now,
  ).first();
  check(session, "Oturum süren doldu. Yeniden giriş yap.", 401);
  if (live) {
    check(!session.hidden);
    return room(env, session.id).fetch(req);
  }
  check(b.op !== "start");
  // Turns the cookie-only guest into an account without moving any row.
  if (b.op === "claim") {
    check(!session.username, "Bu profil zaten bir hesaba bağlı.", 409);
    const user = username();
    await limit(env.LOGIN, "ip:" + ip);
    await limit(env.LOGIN, "account:" + (await digest(user)));
    try {
      await sql(
        "INSERT INTO credentials VALUES(?,?,?,1)",
        session.owner,
        user,
        await verify(user),
      ).run();
    } catch (e) {
      if (String(e).includes("credentials.username"))
        return respond({ error: "Bu kullanıcı adı alınmış." }, 409);
      throw e;
    }
    return respond({ username: user });
  }
  let renew;
  if (session.expires - now < (ttl * 1000) / 2 && b.op !== "delete") {
    await sql(
      "UPDATE sessions SET expires=? WHERE digest=?",
      now + ttl * 1000,
      hash,
    ).run();
    renew = token;
  }
  const events = {
    notify(...ids) {
      for (const id of ids)
        ctx.waitUntil(
          room(env, id)
            .ping()
            .catch(() => {}),
        );
    },
  };
  const result = await service(
    env.DB,
    session.owner,
    b,
    session.owner === env.MODERATOR_ID,
    now,
    events,
  );
  if (b.op === "me") result.username = session.username || null;
  return respond(result, 200, b.op === "delete" ? "" : renew);
}
export default {
  async fetch(req, env, ctx) {
    try {
      return await handle(req, env, ctx);
    } catch (e) {
      const status =
        e.status || (["ZodError", "SyntaxError"].includes(e.name) ? 400 : 500);
      return respond(
        {
          error: e.status
            ? e.message
            : status === 400
              ? "Bilgilerini kontrol et."
              : "İşlem tamamlanamadı. Tekrar dene.",
        },
        status,
      );
    }
  },
};
