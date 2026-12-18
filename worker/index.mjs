import {
  notice,
  policy,
  accepts,
  hex64,
  parseVerifier,
} from "../core/access.mjs";
import { DurableObject } from "cloudflare:workers";
import { check, initialProfile, service, sweep } from "../core/service.mjs";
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
  if (typeof env.MODERATOR_HASH === "string")
    env = { ...env, MODERATOR_HASH: env.MODERATOR_HASH.trim().toLowerCase() };
  if (b.op === "setupStatus") {
    const configured = hex64(env.MODERATOR_HASH);
    const approved =
      configured &&
      hex64(b.fingerprint) &&
      same(b.fingerprint, env.MODERATOR_HASH);
    const registered =
      configured &&
      !!(await sql(
        "SELECT 1 FROM people WHERE owner=?",
        "mod:" + env.MODERATOR_HASH,
      ).first());
    return respond({ configured, approved, registered });
  }
  const settings = policy(env, url.origin);
  const moderator = (owner) =>
    !!owner &&
    (owner === env.MODERATOR_ID ||
      (hex64(env.MODERATOR_HASH) && owner === "mod:" + env.MODERATOR_HASH));
  const stamp = (at) =>
    sign(env.AUTH_PEPPER, "form:" + ip + ":" + url.origin + ":" + at);
  const enrollment = async (value) => {
    if (
      !hex64(env.MODERATOR_HASH) ||
      typeof value !== "string" ||
      !/^\d{13}\.[a-f0-9]{64}\.[a-f0-9]{64}$/.test(value)
    )
      return null;
    const [end, nonce, sig] = value.split(".");
    if (
      +end <= now ||
      !same(
        sig,
        await sign(
          env.AUTH_PEPPER,
          ["enroll", env.MODERATOR_HASH, end, nonce].join(":"),
        ),
      )
    )
      return null;
    const key = "join:" + (await digest(value));
    if (
      !(await sql(
        "SELECT 1 FROM people WHERE owner=? AND hidden=0 AND NOT EXISTS(SELECT 1 FROM limits WHERE key=?)",
        "mod:" + env.MODERATOR_HASH,
        key,
      ).first())
    )
      return null;
    return { key, end: +end };
  };
  const mail = env.MAIL_ACCOUNT;
  const emailLogin = !!mail && (mail.enabled || env.EMAIL_AUTH === "on");
  if (b.op === "policy") {
    if (b.invitation) settings.invited = !!(await enrollment(b.invitation));
    return respond({
      ...settings,
      emailAuth: !!env.MAIL_ACCOUNT?.enabled,
      emailPaused: env.EMAIL_AUTH === "on" && !env.MAIL_ACCOUNT?.enabled,
      emailLogin,
      mailProvider: env.MAIL_ACCOUNT?.providerNotice,
      challenge: env.AUTH_PEPPER ? [now, await stamp(now)] : null,
    });
  }
  const fresh = async () => {
    const [at, mac] = Array.isArray(b.challenge) ? b.challenge : [];
    check(
      !b.website &&
        Number.isSafeInteger(at) &&
        hex64(mac) &&
        same(mac, await stamp(at)) &&
        now - at >= 1500 &&
        now - at < 3600000,
      "Kayıt formunu yenileyip tekrar dene.",
      400,
    );
  };
  if (["emailStart", "emailFinish", "loginEmail"].includes(b.op)) {
    check(
      mail &&
        env.AUTH_PEPPER?.length >= 32 &&
        (b.op !== "loginEmail" || emailLogin),
      "E-posta gönderimi şu an kullanılamıyor.",
      503,
    );
    const context = {
      ip,
      hash,
      fresh,
      enrollment,
      settings,
      wait: (p) => ctx.waitUntil(p),
    };
    if (b.op === "loginEmail") {
      Object.assign(b, await mail.login(b, context), { op: "login" });
    } else {
      const { data, token: sessionToken } = await mail[
        b.op === "emailStart" ? "start" : "finish"
      ](b, context);
      return respond(data, 200, sessionToken);
    }
  }
  if (
    ((b.op === "signup" && !b.setup) || b.op === "claim") &&
    (mail?.enabled || env.EMAIL_AUTH === "on")
  ) {
    check(false, "Devam etmek için e-posta adresini doğrula.", 409);
  }
  // A guest is a profile reachable only through its session cookie. It has no credentials row.
  if (b.op === "guest") {
    check(
      env.AUTH_PEPPER?.length >= 32,
      "Hesap erişimi yapılandırılmadı.",
      503,
    );
    check(settings.open, "Kayıt şu an kapalı.", 403);
    check(
      accepts(b) && !b.transfer,
      "Güncel bilgilendirmeyi ve seçimlerini kontrol et.",
      400,
    );
    await fresh();
    await limit(env.LOGIN, "ip:" + ip);
    await limit(env.SIGNUPS, "signup:" + ip);
    const p = initialProfile(b, now);
    p.permissions = {
      notice,
      at: now,
      adult: true,
      account: false,
      guest: true,
      imported: false,
    };
    const session = random(),
      owner = crypto.randomUUID();
    await env.DB.batch([
      sql("DELETE FROM sessions WHERE expires<=?", now),
      sql(
        "INSERT INTO people VALUES(?,?,?,0,0,1,?)",
        crypto.randomUUID(),
        owner,
        now,
        JSON.stringify(p),
      ),
      sql(
        "INSERT INTO sessions VALUES(?,?,?)",
        await digest(session),
        owner,
        now + ttl * 1000,
      ),
    ]);
    return respond(
      { p, rev: 1, hidden: false, username: null, admin: false },
      200,
      session,
    );
  }
  if (["salt", "signup", "login", "recover", "rotate"].includes(b.op)) {
    check(
      env.AUTH_PEPPER?.length >= 32,
      "Hesap erişimi yapılandırılmadı.",
      503,
    );
    const user = String(b.username || "")
      .trim()
      .toLowerCase();
    check(
      /^[a-z0-9_]{4,26}$/.test(user),
      "Kullanıcı adı 4–26 karakter olmalı. İngilizce harf, rakam ve alt çizgi kullan.",
      400,
    );
    if (b.op === "salt")
      return respond({ salt: await sign(env.AUTH_PEPPER, "salt:" + user) });
    await limit(env.LOGIN, "ip:" + ip);
    await limit(env.LOGIN, "account:" + (await digest(user)));
    check(
      typeof b.proof === "string" && /^[a-f0-9]{64}$/.test(b.proof),
      "Bilgileri kontrol et.",
      400,
    );
    const verifier = await sign(
      env.AUTH_PEPPER,
      "account:" + user + ":" + b.proof,
    );
    const session = random(),
      key = await digest(session);
    let owner = crypto.randomUUID(),
      p,
      rev,
      hidden = false;
    const tasks = [sql("DELETE FROM sessions WHERE expires<=?", now)];
    const recoveryHash = (k) =>
      sign(env.AUTH_PEPPER, "recovery:" + user + ":" + k);
    if (b.op === "recover" || b.op === "rotate") {
      const row = await sql(
        "SELECT owner,verifier FROM credentials WHERE username=?",
        user,
      ).first();
      const old = parseVerifier(row?.verifier);
      check(
        !mail?.verified(row?.owner),
        "Kullanıcı adı veya doğrulama bilgisi yanlış.",
        401,
      );
      const reset = b.op === "recover";
      const ok = reset
        ? hex64(b.recovery) &&
          same(
            await recoveryHash(b.recovery),
            old.recovery || "0".repeat(64),
          ) &&
          old.recovery
        : same(verifier, old.password) &&
          hash &&
          (await sql(
            "SELECT 1 FROM sessions WHERE owner=? AND digest=? AND expires>?",
            row?.owner || "",
            hash,
            now,
          ).first());
      check(ok && row, "Kullanıcı adı veya doğrulama bilgisi yanlış.", 401);
      const recovery = random();
      const stored = verifier + "." + (await recoveryHash(recovery));
      const [update] = await env.DB.batch([
        sql(
          "UPDATE credentials SET verifier=?,version=version+1 WHERE owner=? AND verifier=?",
          stored,
          row.owner,
          row.verifier,
        ),
        sql(
          "DELETE FROM sessions WHERE owner=? AND EXISTS(SELECT 1 FROM credentials WHERE owner=? AND verifier=?)",
          row.owner,
          row.owner,
          stored,
        ),
      ]);
      check(update.meta.changes === 1, "Bilgiler değişti. Yeniden dene.", 409);
      return respond({ recovery }, 200, "");
    }
    let recovery;
    if (b.op === "signup") {
      const setup =
        hex64(b.setup) &&
        hex64(env.MODERATOR_HASH) &&
        same(await digest(b.setup), env.MODERATOR_HASH);
      if (b.setup && !setup)
        check(
          false,
          "Bu sekmenin parmak izi onaylı değil. Yönetici kurulumunu yeniden aç.",
        );
      const invite = await enrollment(b.invitation);
      if (b.invitation)
        check(
          invite && !setup,
          "Davet kullanılmış, geçersiz veya süresi dolmuş.",
          403,
        );
      check(
        settings.open || setup || invite,
        "Deneme üyeliği için yönetici daveti gerekiyor.",
        403,
      );
      if (invite) {
        check(
          b.trial === true && !b.transfer,
          "Deneme koşullarını onayla.",
          400,
        );
        tasks.push(
          sql("INSERT INTO limits VALUES(?,1,?)", invite.key, invite.end),
        );
      }
      check(
        accepts(b),
        "Güncel bilgilendirmeyi ve seçimlerini kontrol et.",
        400,
      );

      if (!setup) await fresh();
      if (setup) owner = "mod:" + env.MODERATOR_HASH;
      p = setup
        ? { name: "Yönetici", visible: false, notify: false, created: now }
        : initialProfile(b, now);
      if (invite) p.trial = true;
      p.permissions = {
        notice,
        at: now,
        adult: true,
        account: true,
        imported: !!b.transfer,
      };
      await limit(env.SIGNUPS, "signup:" + ip);
      recovery = random();
      rev = 1;
      tasks.push(
        sql(
          "INSERT INTO people VALUES(?,?,?,0,0,1,?)",
          crypto.randomUUID(),
          owner,
          now,
          JSON.stringify(p),
        ),
        sql(
          "INSERT INTO credentials VALUES(?,?,?,1)",
          owner,
          user,
          verifier + "." + (await recoveryHash(recovery)),
        ),
      );
    } else {
      const row = await sql(
        "SELECT p.owner,p.data,p.hidden,p.rev,c.verifier FROM credentials c JOIN people p ON c.owner=p.owner WHERE c.username=?",
        user,
      ).first();
      check(
        same(verifier, parseVerifier(row?.verifier).password) && row,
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
    }
    tasks.push(
      sql(
        "INSERT INTO sessions SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM credentials WHERE owner=? AND substr(verifier,1,64)=?)",
        key,
        owner,
        now + ttl * 1000,
        owner,
        verifier,
      ),
    );
    try {
      const result = await env.DB.batch(tasks);
      check(result.at(-1).meta.changes === 1, "Yeniden giriş yap.", 401);
    } catch (e) {
      if (String(e).includes("limits.key"))
        return respond({ error: "Bu davet zaten kullanılmış." }, 409);
      if (
        String(e).includes("credentials.username") ||
        String(e).includes("people.owner")
      )
        return respond({ error: "Bu kullanıcı adı kullanılamıyor." }, 409);
      throw e;
    }
    return respond(
      {
        p,
        rev,
        hidden,
        username: user,
        emailVerified: mail?.verified(owner) || false,
        admin: moderator(owner),
        recovery,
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
  if (b.op === "issueEnrollment") {
    check(
      !session.hidden &&
        hex64(env.MODERATOR_HASH) &&
        session.owner === "mod:" + env.MODERATOR_HASH,
    );
    await limit(env.SIGNUPS, "issue:" + session.owner);
    const end = now + 86400000,
      nonce = random();
    const sig = await sign(
      env.AUTH_PEPPER,
      ["enroll", env.MODERATOR_HASH, end, nonce].join(":"),
    );
    return respond({ invitation: [end, nonce, sig].join("."), end });
  }
  check(b.op !== "start");
  // Turns the cookie-only guest into an account without moving any row.
  if (b.op === "claim") {
    check(!session.username, "Bu profil zaten bir hesaba bağlı.", 409);
    check(
      env.AUTH_PEPPER?.length >= 32,
      "Hesap erişimi yapılandırılmadı.",
      503,
    );
    const user = String(b.username || "")
      .trim()
      .toLowerCase();
    check(
      /^[a-z0-9_]{4,26}$/.test(user),
      "Kullanıcı adı 4–26 karakter olmalı. İngilizce harf, rakam ve alt çizgi kullan.",
      400,
    );
    check(hex64(b.proof), "Bilgileri kontrol et.", 400);
    await limit(env.LOGIN, "ip:" + ip);
    await limit(env.LOGIN, "account:" + (await digest(user)));
    const recovery = random();
    try {
      await sql(
        "INSERT INTO credentials VALUES(?,?,?,1)",
        session.owner,
        user,
        (await sign(env.AUTH_PEPPER, "account:" + user + ":" + b.proof)) +
          "." +
          (await sign(env.AUTH_PEPPER, "recovery:" + user + ":" + recovery)),
      ).run();
    } catch (e) {
      if (String(e).includes("credentials.username"))
        return respond({ error: "Bu kullanıcı adı alınmış." }, 409);
      throw e;
    }
    return respond({ username: user, recovery });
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
  if (moderator(session.owner))
    check(
      ["me", "moderate", "export", "delete"].includes(b.op),
      "Yönetici hesabı sosyal özellikleri kullanamaz.",
    );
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
    moderator(session.owner),
    now,
    events,
  );
  if (b.op === "me") {
    result.username = session.username || null;
    result.emailVerified = mail?.verified(session.owner) || false;
  }
  return respond(result, 200, b.op === "delete" ? "" : renew);
}
export default {
  async scheduled(_, env) {
    await sweep(env.DB);
  },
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
