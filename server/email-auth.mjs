// VDS-only identity layer. sqlite transactions below are synchronous: never await in them.
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { domainToASCII } from "node:url";
import { derive } from "../core/password.mjs";
import { accepts, hex64, notice, parseVerifier } from "../core/access.mjs";
import { initialProfile, check } from "../core/service.mjs";
const minute = 60_000,
  hour = 60 * minute,
  day = 24 * hour,
  life = 10 * minute;
const rejected = "Kod geçersiz veya süresi dolmuş.",
  badLogin = "Kullanıcı adı veya şifre yanlış.";
const retry = "Çok fazla istek. Bir süre sonra tekrar dene.";
const deny = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "sharklasers.com",
  "yopmail.com",
  "10minutemail.com",
  "tempmail.com",
]);
const h = (key, s) => createHmac("sha256", key).update(s).digest("hex");
const sha = (s) => createHash("sha256").update(s).digest("hex");
const eq = (a, b) =>
  hex64(a) &&
  hex64(b) &&
  timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
const name = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase();
function username(v) {
  const n = name(v);
  check(
    /^[a-z0-9_]{4,26}$/.test(n),
    "Kullanıcı adı 4–26 karakter olmalı. İngilizce harf, rakam ve alt çizgi kullan.",
    400,
  );
  return n;
}
export function normalizeMailbox(raw) {
  check(
    typeof raw === "string" && raw.length < 320,
    "Geçerli bir e-posta adresi yaz.",
    400,
  );
  const string = raw.trim();
  const i = string.lastIndexOf("@");
  const local = string.slice(0, i).toLowerCase(),
    domain = domainToASCII(string.slice(i + 1)).toLowerCase();
  check(
    i > 0 &&
      local.length <= 64 &&
      /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+$/.test(local) &&
      !local.startsWith(".") &&
      !local.endsWith(".") &&
      !local.includes("..") &&
      domain.includes(".") &&
      domain
        .split(".")
        .every((p) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p)) &&
      local.length + domain.length < 254,
    "Geçerli bir e-posta adresi yaz.",
    400,
  );
  return local + "@" + domain;
}
const bucketAddress = (a) => {
  let [l, d] = a.split("@");
  if (d === "gmail.com" || d === "googlemail.com")
    return l.split("+")[0].replaceAll(".", "") + "@gmail.com";
  if (["outlook.com", "hotmail.com", "live.com"].includes(d))
    return l.split("+")[0] + "@" + d;
  return a;
}; // anti-abuse only; never merge account identifiers
export function createEmailAuth(
  db,
  pepper,
  transport,
  clock = () => Date.now(),
) {
  const one = (q, ...v) => db.prepare(q).get(...v),
    run = (q, ...v) => db.prepare(q).run(...v);
  const tx = (fn) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const r = fn();
      db.exec("COMMIT");
      return r;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
  const tag = (namespace, ...v) =>
    h(pepper, JSON.stringify(["ikiva-mail-v1", namespace, ...v]));
  const addrKey = (a) => tag("address", a),
    acct = (k) =>
      one(
        "SELECT c.owner,c.username,c.verifier,c.version FROM account_mail a JOIN credentials c ON c.owner=a.owner WHERE a.address_key=?",
        k,
      );
  const verified = (owner) =>
    !!owner && !!one("SELECT 1 FROM account_mail WHERE owner=?", owner);
  const active = (digest, now) =>
    digest &&
    one(
      "SELECT s.owner,c.username,c.verifier,c.version FROM sessions s LEFT JOIN credentials c ON c.owner=s.owner WHERE s.digest=? AND s.expires>?",
      digest,
      now,
    );
  // Sliding expiry buckets keyed with a secret, never an address or IP. Count accepted traffic only.
  const spend = (n, dimension, value, cap, period) => {
    const key = "mail:" + tag("rate", dimension, value);
    const m = run(
      "INSERT INTO limits(key,hits,until) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN until<=? THEN 1 ELSE hits+1 END,until=CASE WHEN until<=? THEN excluded.until ELSE until END WHERE until<=? OR hits<?",
      key,
      n + period,
      n,
      n,
      n,
      cap,
    );
    return m.changes === 1;
  };
  const prune = (n) => {
    run("DELETE FROM mail_codes WHERE expires<=?", n);
    run("DELETE FROM limits WHERE until<=? AND key LIKE 'mail:%'", n);
  };
  const proofFor = (user, proof) => h(pepper, "account:" + user + ":" + proof);
  const saltFor = (user) => h(pepper, "salt:" + user);
  const checkedPw = (p) =>
    check(
      typeof p === "string" && p.length >= 8 && p.length <= 128,
      "Şifre 8–128 karakter olmalı.",
      400,
    );
  let busy = 0;
  const deriveBounded = async (password, salt) => {
    checkedPw(password);
    check(busy < 4, retry, 429);
    busy++;
    try {
      return await derive(password, salt);
    } finally {
      busy--;
    }
  };
  const purposes = ["signup", "claim", "link", "reset"];
  function sessionFor(purpose, digest, now, b, starting) {
    const s = active(digest, now);
    if (purpose === "claim")
      check(s && !s.username, "Misafir profiline yeniden giriş yap.", 401);
    if (purpose === "link") {
      check(s?.username && !verified(s.owner), "Bu işlem kullanılamıyor.", 403);
      if (starting)
        check(spend(now, "link-password", s.owner, 8, 15 * minute), retry, 429);
      check(
        hex64(b.proof) &&
          eq(parseVerifier(s.verifier).password, proofFor(s.username, b.proof)),
        badLogin,
        401,
      );
    }
    if (purpose === "signup")
      check(
        !s,
        "Önce mevcut profilden çık veya profilini hesaba dönüştür.",
        409,
      );
    return s;
  }
  function scope(purpose, b, s, digest, key) {
    if (purpose === "claim")
      return tag("claim", digest, s.owner, username(b.username));
    if (purpose === "link")
      return tag("link", digest, s.owner, s.version, s.verifier);
    if (purpose === "signup")
      return tag("signup", username(b.username), b.invitation || "");
    const c = acct(key);
    return c ? tag("reset", c.owner, c.version) : tag("reset-empty", key);
  }
  async function validateSignup(b, ctx, first) {
    check(!b.setup, "Bu işlem kullanılamıyor.", 403);
    const invite = b.invitation ? await ctx.enrollment(b.invitation) : null;
    check(
      !b.invitation || invite,
      "Davet kullanılmış, geçersiz veya süresi dolmuş.",
      403,
    );
    check(ctx.settings.open || invite, "Kayıt şu an kapalı.", 403);
    check(
      accepts(b) && (!invite || (b.trial === true && !b.transfer)),
      "Güncel bilgilendirmeyi ve seçimlerini kontrol et.",
      400,
    );
    if (first) await ctx.fresh();
    const p = initialProfile(b, clock());
    if (invite) p.trial = true;
    p.permissions = {
      notice,
      at: clock(),
      adult: true,
      account: true,
      imported: !!b.transfer,
    };
    return { p, invite };
  }
  async function start(b, c) {
    check(transport, "E-posta gönderimi şu an kullanılamıyor.", 503);
    const n = clock(),
      purpose = b.purpose;
    check(purposes.includes(purpose), "İstek hatalı.", 400);
    check(spend(n, "origin", c.ip, 16, 10 * minute), retry, 429);
    const address = normalizeMailbox(b.email),
      key = addrKey(address);
    if (purpose !== "reset")
      check(
        ![...deny].some(
          (d) =>
            address.endsWith("@" + d) ||
            address.split("@")[1].endsWith("." + d),
        ),
        "Kalıcı olarak erişebildiğin bir e-posta adresi kullan.",
        400,
      );
    const session = sessionFor(purpose, c.hash, n, b, true);
    if (purpose === "signup") await validateSignup(b, c, true);
    else if (purpose === "reset") await c.fresh();
    const binding = scope(purpose, b, session, c.hash, key),
      ticket = randomBytes(32).toString("hex"),
      code = String(randomInt(1_000_000)).padStart(6, "0");
    prune(n);
    // Same response, ticket shape and no waiting on SMTP for filtered and valid addresses.
    const bucket = bucketAddress(address),
      existing = acct(key);
    const allowed = tx(
      () =>
        spend(n, "cooldown", bucket, 1, minute) &&
        spend(n, "address-hour", bucket, 4, hour) &&
        spend(n, "address-day", bucket, 8, day) &&
        spend(n, "ip-hour", c.ip, 25, hour) &&
        (purpose === "reset" ? !!existing : !existing) &&
        spend(n, "global-hour", "all", 100, hour) &&
        spend(n, "global-day", "all", 400, day),
    );
    if (allowed) {
      const id = sha(ticket);
      run(
        "INSERT INTO mail_codes(ticket,purpose,address_key,binding,verifier,expires,attempts) VALUES(?,?,?,?,?,?,0)",
        id,
        purpose,
        key,
        binding,
        tag("code", id, binding, code),
        n + life,
      );
      c.wait(
        Promise.resolve()
          .then(() =>
            transport.send({
              to: address,
              code,
              purpose,
              lang: b.lang === "en" ? "en" : "tr",
            }),
          )
          .catch(() => {
            run("DELETE FROM mail_codes WHERE ticket=?", id);
            console.warn("ikiva: transactional delivery failed");
          }),
      );
    }
    return { data: { ticket, retryAfter: 60, expiresIn: 600 } };
  }
  function lookup(b, c, n) {
    check(
      purposes.includes(b.purpose) &&
        hex64(b.ticket) &&
        typeof b.code === "string" &&
        /^\d{6}$/.test(b.code),
      rejected,
      400,
    );
    const address = normalizeMailbox(b.email),
      key = addrKey(address),
      id = sha(b.ticket),
      s = sessionFor(b.purpose, c.hash, n, b, false),
      binding = scope(b.purpose, b, s, c.hash, key);
    return { key, id, binding, s };
  }
  function checkCode(b, x, n) {
    const row = one("SELECT * FROM mail_codes WHERE ticket=?", x.id);
    return (
      row &&
      row.expires > n &&
      row.attempts < 5 &&
      row.purpose === b.purpose &&
      row.address_key === x.key &&
      eq(row.binding, x.binding) &&
      eq(row.verifier, tag("code", x.id, x.binding, b.code))
    );
  }
  async function finish(b, c) {
    check(transport, "E-posta gönderimi şu an kullanılamıyor.", 503);
    let n = clock();
    check(spend(n, "verify-ip", c.ip, 40, 10 * minute), retry, 429);
    const x = lookup(b, c, n);
    if (!checkCode(b, x, n)) {
      run(
        "UPDATE mail_codes SET attempts=attempts+1 WHERE ticket=? AND expires>? AND attempts<5",
        x.id,
        n,
      );
      check(false, rejected, 400);
    }
    const p = b.purpose,
      signup = p === "signup" ? await validateSignup(b, c, false) : null;
    let resetProof;
    if (p === "reset") {
      const row = acct(x.key);
      check(row, rejected, 400);
      resetProof = await deriveBounded(b.password, saltFor(row.username));
    }
    if (p === "claim" || p === "signup")
      check(hex64(b.proof), "Bilgileri kontrol et.", 400);
    // Verify again after any await; validation, removal, identity change and session rotation commit together.
    try {
      return tx(() => {
        n = clock();
        const y = lookup(b, c, n);
        check(checkCode(b, y, n), rejected, 400);
        run("DELETE FROM mail_codes WHERE ticket=?", y.id);
        if (p === "reset") {
          const row = acct(y.key);
          run(
            "UPDATE credentials SET verifier=?,version=version+1 WHERE owner=?",
            proofFor(row.username, resetProof),
            row.owner,
          );
          run("DELETE FROM sessions WHERE owner=?", row.owner);
          run("DELETE FROM mail_codes WHERE address_key=?", y.key);
          return { data: { ok: true }, token: "" };
        }
        if (p === "link") {
          run(
            "INSERT INTO account_mail(owner,address_key,verified_at) VALUES(?,?,?)",
            y.s.owner,
            y.key,
            n,
          );
          run(
            "UPDATE credentials SET verifier=substr(verifier,1,64),version=version+1 WHERE owner=?",
            y.s.owner,
          );
          run(
            "DELETE FROM sessions WHERE owner=? AND digest<>?",
            y.s.owner,
            c.hash,
          );
          return { data: { emailVerified: true } };
        }
        const owner = p === "claim" ? y.s.owner : randomUUID(),
          user = username(b.username);
        if (p === "signup") {
          if (signup.invite)
            run(
              "INSERT INTO limits(key,hits,until) VALUES(?,1,?)",
              signup.invite.key,
              signup.invite.end,
            );
          run(
            "INSERT INTO people VALUES(?,?,?,0,0,1,?)",
            randomUUID(),
            owner,
            n,
            JSON.stringify(signup.p),
          );
        } else {
          run(
            "UPDATE people SET data=json_set(data,'$.permissions.account',json('true'),'$.permissions.guest',json('false')),rev=rev+1 WHERE owner=?",
            owner,
          );
          run("DELETE FROM sessions WHERE owner=?", owner);
        }
        run(
          "INSERT INTO credentials(owner,username,verifier,version) VALUES(?,?,?,1)",
          owner,
          user,
          proofFor(user, b.proof),
        );
        run(
          "INSERT INTO account_mail(owner,address_key,verified_at) VALUES(?,?,?)",
          owner,
          y.key,
          n,
        );
        const token = randomBytes(32).toString("hex");
        run(
          "INSERT INTO sessions VALUES(?,?,?)",
          sha(token),
          owner,
          n + 30 * day,
        );
        const row = one(
          "SELECT data,rev,hidden FROM people WHERE owner=?",
          owner,
        );
        return {
          data: {
            p: JSON.parse(row.data),
            rev: row.rev,
            hidden: !!row.hidden,
            username: user,
            emailVerified: true,
            admin: false,
          },
          token,
        };
      });
    } catch (e) {
      if (String(e.message).includes("UNIQUE constraint"))
        check(
          false,
          "Hesap oluşturulamadı. Kullanıcı adını veya doğrulama bilgilerini kontrol et.",
          409,
        );
      throw e;
    }
  }
  async function login(b, c) {
    const n = clock(),
      address = normalizeMailbox(b.email),
      key = addrKey(address);
    check(
      spend(n, "login-ip", c.ip, 20, 10 * minute) &&
        spend(n, "login-address", key, 12, 10 * minute),
      retry,
      429,
    );
    const row = acct(key),
      user = row?.username || tag("absent", key).slice(0, 20);
    const proof = await deriveBounded(b.password, saltFor(user));
    check(
      eq(proofFor(user, proof), parseVerifier(row?.verifier).password) && row,
      badLogin,
      401,
    );
    return { username: user, proof };
  }
  return {
    enabled: !!transport,
    providerNotice: transport?.providerNotice,
    verified,
    login,
    start,
    finish,
    prune,
  };
}
