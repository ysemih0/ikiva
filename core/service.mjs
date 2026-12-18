import { distances, distanceSQL } from "./cities.mjs";
import { isCountry } from "./countries.mjs";
import { z } from "zod";
import { age, match, config } from "./model.mjs";
import { inviteReport } from "./invite-assessment.mjs";
import { compare, modeIds } from "./modes.mjs";
import { translatorFor } from "./i18n/server.mjs";
import { blank, sections } from "./tr.mjs";
import { terms, special } from "./access.mjs";
import {
  limit as thoughtLimit,
  length as thoughtLength,
  promptIds,
} from "./thoughts.mjs";
// KVKK m.6 özel nitelikli veri: aranan cinsiyet (cinsel hayat) ve ilişki modeli cevabı. Ayrı açık rıza olmadan saklanmaz.
export const specialKeys = ["2-3"];
export function stripSpecial(p) {
  const answers = { ...p.answers };
  for (const k of specialKeys) delete answers[k];
  return { ...p, seek: [], answers };
}
const kinds = ["bilgi", "duzeltme", "silme", "itiraz", "diger"];
const year = 365 * 86400000;
const int = (n = 0, m = 3) => z.number().int().min(n).max(m);
const str = (n) => z.string().trim().max(n);
const prefs = z.object({
  name: str(32).min(2),
  city: str(50),
  // İsteğe bağlı ISO ülke kodu. Boş ya da yok: eski profiller, şehir metniyle aynen çalışır.
  country: z
    .string()
    .refine((c) => c === "" || isCountry(c))
    .optional(),
  tags: str(140),
  bio: str(400),
  tone: int(),
  gender: int(),
  seek: z.array(int()).max(4),
  min: int(18, 110),
  max: int(18, 110),
  ageWeight: int(),
  cityWeight: int(),
  notify: z.boolean(),
  visible: z.boolean(),
  research: z.boolean(),
  step: int(0, sections.flat().length - 1),
  answers: z.record(
    z.string().regex(/^(?:[0-9]|1[0-3])-[0-9]{1,2}$/),
    z.object({
      x: int(0, 5),
      want: int(0, 5).optional(),
      w: int().optional(),
      tol: int(0, 3).optional(),
    }),
  ),
});
export function check(ok, msg = "Bu işlem kullanılamıyor.", status = 403) {
  if (!ok) throw Object.assign(Error(msg), { status });
}
const valid = (ok, msg = "Bilgileri kontrol et.") => check(ok, msg, 400);
function validate(p) {
  valid(p.min <= p.max, "Yaş aralığını kontrol et.");
  for (const [key, r] of Object.entries(p.answers)) {
    let [g, i] = key.split("-").map(Number),
      item = sections[g][i];
    valid(item && key === g + "-" + i);
    if (g === 2)
      valid(
        r.x < item.split("|").length &&
          (!r.want || r.want < item.split("|").length),
      );
    if (g >= 2 && g <= 5 && r.w) valid(r.want, "Önce bir partner tercihi seç.");
    // Keşif modülleri (7+) yalnız kişinin kendi yanıtıdır: beklenti ve önem taşımaz.
    if (g >= 7) valid(!r.want && !r.w && r.tol == null && r.x >= 1);
  }
  if (p.visible)
    valid(
      p.city.length > 1 && p.answers["2-0"]?.x,
      "Keşif için şehir ve ilişki amacı gerekli.",
    );
}
// Romantik dışı modlar: iki taraf da o modu açmış, yaşlar karşılıklı aralıkta, isteyen için aynı cinsiyet.
const circleModes = modeIds.filter((m) => m !== "romantic");
function eligible(p, q, mode, tx) {
  const a = p.circle,
    c = q.circle;
  if (!a?.modes?.includes(mode) || !c?.modes?.includes(mode)) return null;
  if (!!p.trial !== !!q.trial) return null;
  const x = age(p.birth),
    y = age(q.birth);
  if (y < a.min || y > a.max || x < c.min || x > c.max) return null;
  if ((a.same || c.same) && (p.gender !== q.gender || p.gender > 2))
    return null;
  const r = compare(p, q, mode, tx);
  return r.score == null ? null : r;
}
function fromAge(years, now) {
  const d = new Date(now);
  d.setUTCFullYear(d.getUTCFullYear() - years);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
export function initialProfile(b, now) {
  valid(b.terms === true, "Kullanım Koşullarını onayla.");
  // Sign-up asks only for age. The stored date keeps that age until the same day next year.
  const birth =
    b.age != null
      ? fromAge(int(0, 130).parse(b.age), now)
      : z.string().date().parse(b.birth);
  valid(age(birth) >= 18 && age(birth) <= 110, "İkiva 18 yaş ve üzeri için.");
  const name = str(32).min(2).parse(b.name);
  const p = {
    ...blank,
    birth,
    name,
    terms: { version: terms, at: now },
    instrument: config.instrument,
  };
  if (b.transfer) {
    const imported = prefs.parse({
      ...blank,
      name,
      answers: b.transfer.answers,
      step: b.transfer.step,
    });
    validate(imported);
    p.answers = stripSpecial(imported).answers;
    p.step = imported.step;
  }
  return p;
}
const parse = (row) => JSON.parse(row.data);
const day = 86400000;
export const revealDelay = 10 * 60000;
// The client re-encodes to JPEG, which also drops EXIF location. The server only accepts that shape.
const jpeg = z
  .string()
  .max(400000)
  .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/);
const uuid = () => crypto.randomUUID();
export async function service(
  db,
  owner,
  b,
  admin = false,
  now = Date.now(),
  events = null,
) {
  check(owner, "Giriş yapmalısın.", 401);
  const sql = (s, ...v) => db.prepare(s).bind(...v);
  const one = (...a) => sql(...a).first(),
    all = async (...a) => (await sql(...a).all()).results,
    run = (...a) => sql(...a).run();
  valid(b && typeof b === "object");
  let { op, id, token } = b;
  valid(typeof op === "string" && op.length < 20);
  // Rapor açıklamalarının dili. Puanlar dilden bağımsızdır.
  const tx = translatorFor(b.lang);
  if (
    ![
      "me",
      "messages",
      "matches",
      "links",
      "discover",
      "reveal",
      "myphoto",
    ].includes(op) ||
    !events
  ) {
    const bucket = [
      "send",
      "report",
      "invite",
      "like",
      "save",
      "accept",
      "photo",
      "request",
      "think",
    ].includes(op)
      ? op
      : "other";
    const rate = await one(
      "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits",
      owner + ":" + bucket + ":" + Math.floor(now / 60000),
      now + 120000,
    );
    check(
      rate.hits <=
        ({
          send: 15,
          report: 4,
          invite: 4,
          like: 15,
          accept: 5,
          save: 100,
          photo: 10,
          request: 3,
          think: 20,
        }[bucket] || 100),
      "Çok hızlı işlem yaptın. Bir dakika bekle.",
      429,
    );
    if (rate.hits === 1) await run("DELETE FROM limits WHERE until<?", now);
  }
  const me = await one("SELECT * FROM people WHERE owner=?", owner);
  if (op === "start") {
    valid(!me);
    const p = initialProfile(b, now);
    await run(
      "INSERT INTO people VALUES(?,?,?,0,0,1,?)",
      uuid(),
      owner,
      now,
      JSON.stringify(p),
    );
    return { p, rev: 1, admin };
  }
  if (op === "me" && !me) return { p: null, admin };
  check(me);
  const u = me.id,
    p = parse(me);
  if (op === "me") return { p, rev: me.rev, admin, hidden: !!me.hidden };
  // Güncellenen Kullanım Koşulları onaylanana kadar yalnız hak kullanımı ve onay işlemleri açık.
  if (
    !admin &&
    p.terms?.version !== terms &&
    !["terms", "export", "delete", "request", "requests", "special"].includes(
      op,
    )
  )
    check(false, "Güncellenen Kullanım Koşullarını onayla.", 428);
  const update = (next, rev) =>
    sql(
      "UPDATE people SET data=?,rev=rev+1 WHERE id=? AND rev=?",
      JSON.stringify(next),
      u,
      rev,
    );
  const fresh = (res) =>
    check(
      res.meta.changes === 1,
      "Başka bir sekmede değişiklik var. Sayfayı yenile.",
      409,
    );
  // after: yalnız hemen önceki ifade bir satır değiştirdiyse yazılır (sürüm çakışmasında kayıt düşmez).
  const erased = (reason, after = false) =>
    sql(
      "INSERT INTO erasures(at,reason,count,owner) SELECT ?,?,1,?" +
        (after ? " WHERE changes()=1" : ""),
      now,
      reason,
      owner,
    );
  if (op === "terms") {
    valid(b.terms === true, "Kullanım Koşullarını onayla.");
    const next = { ...p, terms: { version: terms, at: now } };
    fresh(await update(next, me.rev).run());
    return { p: next, rev: me.rev + 1 };
  }
  if (op === "special") {
    const rev = int(1, 1e9).parse(b.rev);
    if (b.on === true) {
      valid(b.consent === true, "Açık rıza kutusunu işaretle.");
      const next = { ...p, special: { version: special, at: now } };
      fresh(await update(next, rev).run());
      return { p: next, rev: rev + 1 };
    }
    valid(b.on === false);
    const next = { ...stripSpecial(p), special: null, specialOff: now };
    const [res] = await db.batch([
      update(next, rev),
      erased("special-withdrawn", true),
    ]);
    fresh(res);
    return { p: next, rev: rev + 1 };
  }
  const mine = () =>
    all(
      "SELECT id,kind,body,at,state,answer,closed FROM requests WHERE owner=? ORDER BY at DESC LIMIT 20",
      owner,
    );
  if (op === "requests") return { requests: await mine() };
  if (op === "request") {
    valid(kinds.includes(b.kind), "Başvuru türünü seç.");
    const body = str(1000)
      .min(10, "Talebini en az birkaç kelimeyle yaz.")
      .parse(b.body);
    const open = await one(
      "SELECT count(*) n FROM requests WHERE owner=? AND state='open'",
      owner,
    );
    check(
      open.n < 5,
      "Yanıt bekleyen başvuruların var. Önce onlar yanıtlansın.",
      429,
    );
    await run(
      "INSERT INTO requests(id,owner,kind,body,at,state) VALUES(?,?,?,?,?,'open')",
      uuid(),
      owner,
      b.kind,
      body,
      now,
    );
    return { requests: await mine() };
  }
  if (op === "delete") {
    valid(b.confirm === "SİL");
    await db.batch([
      erased("account"),
      sql("DELETE FROM people WHERE id=?", u),
      sql(
        "DELETE FROM limits WHERE substr(key,1,?)=?",
        owner.length + 1,
        owner + ":",
      ),
    ]);
    return {};
  }
  if (op === "export")
    return {
      siteUserId: owner,
      profile: p,
      exposures: await all("SELECT * FROM exposures WHERE actor=?", u),
      actions: await all("SELECT * FROM actions WHERE actor=?", u),
      sent: await all("SELECT * FROM chat WHERE sender=?", u),
      reports: await all(
        "SELECT reason,at,state FROM reports WHERE actor=?",
        u,
      ),
      feedback: await all("SELECT * FROM outcomes WHERE actor=?", u),
      photo:
        (await one("SELECT data,at FROM photos WHERE person=?", u)) || null,
      requests: await mine(),
      ties: await all("SELECT * FROM ties WHERE actor=?", u),
      thoughts: await all(
        "SELECT prompt,body,at FROM thoughts WHERE person=?",
        u,
      ),
    };
  const myThoughts = () =>
    all("SELECT prompt,body,at FROM thoughts WHERE person=? ORDER BY at", u);
  if (op === "mythoughts") return { thoughts: await myThoughts() };
  if (op === "myphoto")
    return {
      photo:
        (await one("SELECT data FROM photos WHERE person=?", u))?.data || null,
    };
  if (op === "photo") {
    if (b.data == null) await run("DELETE FROM photos WHERE person=?", u);
    else
      await run(
        "INSERT INTO photos VALUES(?,?,?) ON CONFLICT(person) DO UPDATE SET data=excluded.data,at=excluded.at",
        u,
        jpeg.parse(b.data),
        now,
      );
    return {};
  }
  if (op === "moderate") {
    check(admin);
    if (b.photo) {
      z.string().uuid().parse(b.photo);
      return {
        photo:
          (
            await one(
              "SELECT f.data FROM reports r JOIN photos f ON f.person=r.peer WHERE r.id=? AND r.kind='photo'",
              b.photo,
            )
          )?.data || null,
      };
    }
    if (b.thought) {
      z.string().uuid().parse(b.thought);
      return {
        thoughts: await all(
          "SELECT t.prompt,t.body FROM reports r JOIN thoughts t ON t.person=r.peer WHERE r.id=? AND r.kind='thought'",
          b.thought,
        ),
      };
    }
    if (id) {
      z.string().uuid().parse(id);
      valid(["closed", "suspended", "restored", "removed"].includes(b.state));
      let tasks = [sql("UPDATE reports SET state=? WHERE id=?", b.state, id)];
      if (b.state === "removed")
        tasks.push(
          sql(
            "DELETE FROM photos WHERE person=(SELECT peer FROM reports WHERE id=? AND kind='photo')",
            id,
          ),
          sql(
            "DELETE FROM thoughts WHERE person=(SELECT peer FROM reports WHERE id=? AND kind='thought')",
            id,
          ),
        );
      tasks.push(
        sql(
          "UPDATE people SET hidden=EXISTS(SELECT 1 FROM reports WHERE peer=people.id AND state='suspended') WHERE id=(SELECT peer FROM reports WHERE id=?)",
          id,
        ),
      );
      await db.batch(tasks);
    }
    if (b.request) {
      z.string().uuid().parse(b.request);
      const answer = str(2000).min(2, "Yanıtı yaz.").parse(b.answer);
      await run(
        "UPDATE requests SET state='closed',answer=?,closed=? WHERE id=? AND state='open'",
        answer,
        now,
        b.request,
      );
    }
    return {
      requests: await all(
        "SELECT id,owner,kind,body,at FROM requests WHERE state='open' ORDER BY at LIMIT 100",
      ),
      queue: await all(
        "SELECT id,reason,state,at,kind FROM reports WHERE state IN ('open','suspended') ORDER BY at LIMIT 100",
      ),
      usage: await one(
        "SELECT count(*) accounts,sum(active) visible FROM people",
      ),
    };
  }
  if (op === "save") {
    let next = { ...p, ...prefs.parse(b.p) };
    if (!p.special) next = stripSpecial(next);
    validate(next);
    if (!p.visible && next.visible)
      valid(b.share === true, "Paylaşımı onayla.");
    if (!p.visible && next.visible) next.sharedAt = now;
    if (p.visible && !next.visible) next.unsharedAt = now;
    if (p.research && !next.research) next.optOut = now;
    if (!p.research && next.research) next.optIn = now;
    const rev = int(1, 1e9).parse(b.rev);
    const tasks = [
      sql(
        "UPDATE people SET data=?,active=?,rev=rev+1 WHERE id=? AND rev=?",
        JSON.stringify(next),
        +next.visible,
        u,
        rev,
      ),
    ];
    if (!next.research && p.research)
      for (const table of ["exposures", "outcomes"])
        tasks.push(
          sql(
            "DELETE FROM " +
              table +
              " WHERE (actor=? OR peer=?) AND EXISTS(SELECT 1 FROM people WHERE id=? AND rev=? AND json_extract(data,'$.research')=0)",
            u,
            u,
            u,
            rev + 1,
          ),
        );
    const [res] = await db.batch(tasks);
    check(
      res.meta.changes === 1,
      "Başka bir sekmede değişiklik var. Sayfayı yenile.",
      409,
    );
    return { p: next, rev: rev + 1 };
  }
  check(!me.hidden, "Hesabın incelemede.");
  if (op === "think") {
    valid(promptIds.includes(b.prompt), "Bir soru seç.");
    if (b.body == null || b.body === "")
      await run(
        "DELETE FROM thoughts WHERE person=? AND prompt=?",
        u,
        b.prompt,
      );
    else {
      const body = str(thoughtLength)
        .min(2, "Birkaç kelime yaz.")
        .parse(b.body);
      // Sınır tek ifadede: aynı anda gelen iki kayıt dördüncü kartı açamaz.
      const r = await run(
        "INSERT INTO thoughts(person,prompt,body,at) SELECT ?,?,?,? WHERE (SELECT count(*) FROM thoughts WHERE person=? AND prompt<>?)<? ON CONFLICT(person,prompt) DO UPDATE SET body=excluded.body,at=excluded.at",
        u,
        b.prompt,
        body,
        now,
        u,
        b.prompt,
        thoughtLimit,
      );
      valid(r.meta.changes, "En çok " + thoughtLimit + " kart yazabilirsin.");
    }
    return { thoughts: await myThoughts() };
  }
  if (op === "circle") {
    const c = z
      .object({
        modes: z.array(z.enum(circleModes)).max(3),
        min: int(18, 110),
        max: int(18, 110),
        same: z.boolean(),
      })
      .parse(b.circle);
    const list = [...new Set(c.modes)];
    valid(c.min <= c.max, "Yaş aralığını kontrol et.");
    if (list.length) valid(p.city?.length > 1, "Keşif için şehir gerekli.");
    if (c.same) valid(p.gender <= 2, "Önce profilinde cinsiyetini seç.");
    const before = p.circle?.modes || [];
    if (list.some((m) => !before.includes(m)))
      valid(b.share === true, "Paylaşımı onayla.");
    const rev = int(1, 1e9).parse(b.rev);
    const next = { ...p, circle: { ...c, modes: list } };
    // Tablo yalnız profil sürümü gerçekten ilerlediyse değişir (sürüm çakışmasında dokunulmaz).
    const ok = " WHERE EXISTS(SELECT 1 FROM people WHERE id=? AND rev=?)";
    const [res] = await db.batch([
      update(next, rev),
      sql(
        "DELETE FROM circles WHERE person=? AND EXISTS(SELECT 1 FROM people WHERE id=? AND rev=?)",
        u,
        u,
        rev + 1,
      ),
      ...list.map((m) =>
        sql(
          "INSERT INTO circles(person,mode) SELECT ?,?" + ok,
          u,
          m,
          u,
          rev + 1,
        ),
      ),
    ]);
    fresh(res);
    return { p: next, rev: rev + 1 };
  }
  if (op === "discover") {
    const mode = b.mode ?? "romantic";
    valid(modeIds.includes(mode));
    const romantic = mode === "romantic";
    if (romantic) check(me.active, "Önce keşfi aç.");
    else check(p.circle?.modes?.includes(mode), "Önce bu modda keşfi aç.");
    const cursor = b.after
      ? z
          .object({
            id: z.string().uuid(),
            wrap: z.boolean(),
            distance: int(0, 9999).default(0),
            pivot: z.string().regex(/^[0-9a-f]{8}$/),
          })
          .parse(b.after)
      : null;
    const pivot =
      cursor?.pivot ??
      (
        (parseInt(u.slice(0, 8), 16) +
          Math.imul(Math.floor(now / day), 2654435761)) >>>
        0
      )
        .toString(16)
        .padStart(8, "0");
    // Apply proximity before LIMIT. Keep the daily rotation within a distance.
    // Romantik havuz actions, diğer modlar circles ve ties üzerinden; engel her modda geçerli.
    const rows = await all(
      `WITH pool AS (
         SELECT p.id,p.data,${distanceSQL} AS distance, p.id < ? AS wrapped
         FROM ${romantic ? "people p WHERE p.active=1" : "circles c JOIN people p ON p.id=c.person WHERE c.mode=?"}
         AND p.hidden=0 AND p.id<>?
         AND NOT EXISTS (SELECT 1 FROM ${romantic ? "actions WHERE actor=? AND peer=p.id" : "ties WHERE actor=? AND peer=p.id AND mode=?"})
         AND NOT EXISTS (SELECT 1 FROM actions WHERE actor=p.id AND peer=? AND kind='block')
         ${romantic ? "" : "AND NOT EXISTS (SELECT 1 FROM actions WHERE actor=? AND peer=p.id AND kind='block')"}
       )
       SELECT * FROM pool WHERE (distance,wrapped,id) > (?,?,?)
       ORDER BY distance,wrapped,id LIMIT 41`,
      distances(p.city),
      pivot,
      ...(romantic ? [u, u, u] : [mode, u, u, mode, u, u]),
      cursor?.distance ?? -1,
      Number(cursor?.wrap ?? false),
      cursor?.id ?? "",
    );
    const ranks = new Map(rows.map((r) => [r.id, r.distance]));
    const cards = rows
      .slice(0, 40)
      .flatMap((row) => {
        const q = parse(row),
          result = romantic ? match(p, q) : eligible(p, q, mode, tx);
        if (!result || !!p.trial !== !!q.trial) return [];
        const { name, city, country, bio, tags, tone } = q;
        return [
          {
            id: row.id,
            name,
            city,
            country,
            bio,
            tags,
            tone,
            age: age(q.birth),
            result,
          },
        ];
      })
      .sort(
        (a, b) =>
          ranks.get(a.id) - ranks.get(b.id) ||
          (b.result.score ?? -1) - (a.result.score ?? -1),
      );
    if (p.research && romantic) {
      const jobs = cards.flatMap(({ id, result }, pos) => [
        sql(
          "INSERT OR IGNORE INTO exposures SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM people WHERE id IN (?,?) AND json_extract(data,'$.research')=1)=2",
          u,
          id,
          Math.floor(now / day),
          config.version,
          pos + 1,
          result.score,
          result.coverage,
          "full",
          u,
          id,
        ),
      ]);
      if (jobs.length) await db.batch(jobs);
    }
    return {
      mode,
      cards,
      after:
        rows.length > 40
          ? {
              id: rows[39].id,
              wrap: Boolean(rows[39].wrapped),
              distance: rows[39].distance,
              pivot,
            }
          : null,
    };
  }
  if (op === "matches") {
    // Romantik eşleşmeler actions'tan, diğer modlarınki ties'tan; aynı kişi tek satırda, modlarıyla.
    let rows = await all(
      `WITH pairs AS (
         SELECT a.peer id,'romantic' mode,max(a.at,b.at) at,a.seen seen FROM actions a JOIN actions b ON a.peer=b.actor AND a.actor=b.peer
         WHERE a.actor=? AND a.kind='like' AND b.kind='like'
         UNION ALL
         SELECT x.peer,x.mode,max(x.at,y.at),x.seen FROM ties x JOIN ties y ON y.actor=x.peer AND y.peer=x.actor AND y.mode=x.mode
         WHERE x.actor=? AND x.kind='like' AND y.kind='like'
       ), g AS (
         SELECT id,group_concat(mode) modes,min(at) at,max(at) last,max(seen) seen,
         max(CASE WHEN mode='romantic' THEN at END) loved FROM pairs GROUP BY id
       )
       SELECT p.id,json_extract(p.data,'$.name') name,json_extract(p.data,'$.tone') tone,json_extract(p.data,'$.tags') tags,json_extract(p.data,'$.research') research,
       g.modes,g.at,g.last,g.loved,(SELECT count(*) FROM chat WHERE sender=p.id AND recipient=? AND id>g.seen) unread,
       (SELECT count(*) FROM photos WHERE person IN (?,p.id)) photos
       FROM g JOIN people p ON p.id=g.id WHERE p.hidden=0
       AND NOT EXISTS (SELECT 1 FROM actions WHERE kind='block' AND ((actor=? AND peer=p.id) OR (actor=p.id AND peer=?)))
       ORDER BY g.last DESC`,
      u,
      u,
      u,
      u,
      u,
      u,
    );
    const mine = p.tags
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    return {
      // Only the shown fields are read with json_extract; parsing every match's full profile does not scale.
      list: rows.map((r) => ({
        id: r.id,
        name: r.name,
        tone: r.tone,
        unread: r.unread,
        modes: r.modes.split(","),
        days: Math.floor((now - (r.loved ?? r.at)) / day),
        wait: Math.max(0, r.at + revealDelay - now),
        photos: r.photos,
        // Araştırma geri bildirimi yalnız romantik eşleşme için.
        feedback: r.loved != null && p.research && !!r.research,
        common: r.tags
          .split(",")
          .map((x) => x.trim())
          .filter((x) => x && mine.includes(x)),
      })),
    };
  }
  if (op === "invite") {
    let t = uuid();
    const mode = b.mode ?? "romantic";
    valid(modeIds.includes(mode), "Karşılaştırma türünü seç.");
    await db.batch([
      sql("DELETE FROM links WHERE expires<=?", now),
      sql(
        "INSERT INTO links(token,host,guest,expires,confirmed,mode) VALUES(?,?,NULL,?,?,?)",
        t,
        u,
        now + day * 7,
        // Older clients did not ask the host for consent at creation.
        b.consent === true ? 1 : 0,
        mode,
      ),
    ]);
    return { token: t, mode };
  }
  if (op === "inviteStatus") {
    if (!z.string().uuid().safeParse(token).success)
      return { state: "unavailable" };
    // A token permits read-only status discovery, never access to a profile.
    // Join only a visible-to-viewer host. Read host data only for the confirmed recipient.
    const link = await one(
      `SELECT l.host, l.guest, l.expires, l.confirmed, l.mode,
              CASE WHEN l.confirmed=1 AND l.guest=? AND l.expires>? THEN h.data END AS hostData
         FROM links l JOIN people h ON h.id=l.host AND h.hidden=0
        WHERE l.token=? AND NOT EXISTS (
          SELECT 1 FROM actions WHERE kind='block'
          AND ((actor=? AND peer=l.host) OR (actor=l.host AND peer=?))
        )`,
      u,
      now,
      token,
      u,
      u,
    );
    if (!link) return { state: "unavailable" };
    if (link.expires <= now) return { state: "expired" };
    const mode = link.mode;
    if (link.host === u) return { state: "own", mode };
    if (!link.guest) return { state: "available", mode };
    if (link.guest !== u) return { state: "used" };
    if (!link.confirmed) return { state: "pending", mode };
    const host = parse({ data: link.hostData });
    return {
      state: "confirmed",
      mode,
      summary: {
        name: host.name,
        id: link.host,
        result: inviteReport(p, host, mode, tx),
      },
    };
  }
  if (op === "links") {
    const page = z
      .number()
      .int()
      .min(0)
      .max(100000)
      .parse(b.page ?? 0);
    // Filter hidden/blocked peers before paging. One read for all reports, even on refresh.
    const rows = await all(
      `SELECT l.*, peer.id AS other, peer.data AS peerData
       FROM links l LEFT JOIN people peer ON peer.id=CASE WHEN l.host=? THEN l.guest ELSE l.host END
       WHERE (l.host=? OR l.guest=?) AND l.expires>? AND
        (l.guest IS NULL OR (peer.hidden=0 AND NOT EXISTS (
          SELECT 1 FROM actions WHERE kind='block' AND
          ((actor=l.host AND peer=l.guest) OR (actor=l.guest AND peer=l.host))
        )))
       ORDER BY l.expires DESC, l.rowid DESC LIMIT 21 OFFSET ?`,
      u,
      u,
      u,
      now,
      page * 20,
    );
    const list = rows.slice(0, 20).map((l) => {
      const other = l.other && parse({ data: l.peerData });
      return {
        token: l.token,
        mine: l.host === u,
        summary: other
          ? {
              name: other.name,
              id: l.other,
              result: l.confirmed ? inviteReport(p, other, l.mode, tx) : null,
            }
          : null,
        expires: l.expires,
        mode: l.mode,
      };
    });
    return { list, more: rows.length > 20 };
  }
  if (["accept", "confirm", "revoke"].includes(op)) {
    z.string().uuid().parse(token);
    if (op === "revoke") {
      const peers = await one(
        "SELECT host,guest FROM links WHERE token=? AND (host=? OR guest=?)",
        token,
        u,
        u,
      );
      await run(
        "DELETE FROM links WHERE token=? AND (host=? OR guest=?)",
        token,
        u,
        u,
      );
      if (peers?.guest) events?.notify(peers.host, peers.guest);
    } else {
      valid(b.consent === true);
      const r =
        op === "accept"
          ? await run(
              `UPDATE links SET guest=? WHERE token=? AND host<>? AND guest IS NULL AND expires>?
               AND EXISTS (SELECT 1 FROM people WHERE id=links.host AND hidden=0)
               AND NOT EXISTS (SELECT 1 FROM actions WHERE kind='block'
                 AND ((actor=? AND peer=links.host) OR (actor=links.host AND peer=?)))`,
              u,
              token,
              u,
              now,
              u,
              u,
            )
          : await run(
              "UPDATE links SET confirmed=1 WHERE token=? AND host=? AND guest IS NOT NULL AND expires>?",
              token,
              u,
              now,
            );
      valid(r.meta.changes, "Davet geçersiz, kullanılmış veya sana ait.");
      if (events) {
        const peers = await one(
          "SELECT host,guest FROM links WHERE token=?",
          token,
        );
        if (peers?.guest) events.notify(peers.host, peers.guest);
      }
    }
    return {};
  }
  z.string().uuid().parse(id);
  valid(u !== id);
  const peer = await one("SELECT * FROM people WHERE id=? AND hidden=0", id);
  check(peer);
  let q = parse(peer);
  if (op === "like" || op === "pass") check(!!p.trial === !!q.trial);
  const a = await one("SELECT * FROM actions WHERE actor=? AND peer=?", u, id);
  const other = await one(
    "SELECT * FROM actions WHERE actor=? AND peer=?",
    id,
    u,
  );
  const loved = a?.kind === "like" && other?.kind === "like";
  // Diğer modlarda karşılıklı beğeni. Birden çok modda eşleşilmişse en eskisi (reveal süresi için).
  const tie = await one(
    "SELECT min(max(x.at,y.at)) at,max(x.seen) seen FROM ties x JOIN ties y ON y.actor=x.peer AND y.peer=x.actor AND y.mode=x.mode WHERE x.actor=? AND x.peer=? AND x.kind='like' AND y.kind='like'",
    u,
    id,
  );
  const paired = loved || tie?.at != null;
  const pairedAt = Math.min(
    loved ? Math.max(a.at, other.at) : Infinity,
    tie?.at ?? Infinity,
  );
  // Düşünce kartları karşılıklı eşleşmede veya iki tarafın onayladığı davette görünür.
  const sees = async () =>
    paired ||
    !!(await one(
      "SELECT 1 FROM links WHERE confirmed=1 AND expires>? AND ((host=? AND guest=?) OR (host=? AND guest=?))",
      now,
      u,
      id,
      id,
      u,
    ));
  if (op === "block") {
    await db.batch([
      sql(
        "INSERT INTO actions VALUES(?,?,'block',?,0) ON CONFLICT(actor,peer) DO UPDATE SET kind='block',at=excluded.at",
        u,
        id,
        now,
      ),
      sql(
        "DELETE FROM links WHERE (host=? AND guest=?) OR (guest=? AND host=?)",
        id,
        u,
        id,
        u,
      ),
    ]);
    events?.notify(u, id);
    return {};
  }
  check(other?.kind !== "block");
  if (op === "report") {
    check(
      a ||
        (me.active && peer.active) ||
        (await one(
          "SELECT token FROM links WHERE (host=? AND guest=?) OR (host=? AND guest=?)",
          u,
          id,
          id,
          u,
        )) ||
        (await one("SELECT 1 FROM ties WHERE actor=? AND peer=?", u, id)) ||
        (await one(
          "SELECT 1 FROM circles x JOIN circles y ON y.mode=x.mode WHERE x.person=? AND y.person=?",
          u,
          id,
        )),
    );
    const kind = ["photo", "thought"].includes(b.kind) ? b.kind : "general";
    if (kind === "thought")
      check(
        (await sees()) &&
          (await one("SELECT 1 FROM thoughts WHERE person=?", id)),
      );
    if (kind === "photo")
      check(paired && (await one("SELECT 1 FROM photos WHERE person=?", id)));
    await run(
      "INSERT INTO reports(id,actor,peer,reason,at,state,kind) VALUES(?,?,?,?,?,'open',?)",
      uuid(),
      u,
      id,
      str(350).min(3).parse(b.reason),
      now,
      kind,
    );
    return {};
  }
  check(!a || a.kind !== "block");
  if (op === "thoughts") {
    check(await sees());
    return {
      thoughts: await all(
        "SELECT prompt,body FROM thoughts WHERE person=? ORDER BY at",
        id,
      ),
    };
  }
  if (
    (op === "like" || op === "pass") &&
    (b.mode ?? "romantic") !== "romantic"
  ) {
    const mode = b.mode;
    valid(circleModes.includes(mode));
    check(
      !(await one(
        "SELECT 1 FROM ties WHERE actor=? AND peer=? AND mode=?",
        u,
        id,
        mode,
      )) &&
        (
          await one(
            "SELECT count(*) n FROM circles WHERE mode=? AND person IN (?,?)",
            mode,
            u,
            id,
          )
        ).n === 2 &&
        eligible(p, q, mode, tx),
    );
    await run(
      "INSERT INTO ties(actor,peer,mode,kind,at,seen) VALUES(?,?,?,?,?,0)",
      u,
      id,
      mode,
      op,
      now,
    );
    const theirs = await one(
      "SELECT kind FROM ties WHERE actor=? AND peer=? AND mode=?",
      id,
      u,
      mode,
    );
    const both = op === "like" && theirs?.kind === "like";
    if (both) events?.notify(u, id);
    return { paired: both };
  }
  if (op === "like" || op === "pass") {
    check(me.active && peer.active && !a && match(p, q));
    await run("INSERT INTO actions VALUES(?,?,?,?,0)", u, id, op, now);
    if (op === "like" && other?.kind === "like") events?.notify(u, id);
    return { paired: op === "like" && other?.kind === "like" };
  }
  check(paired);
  if (op === "send") {
    let body = str(1200).min(1).parse(b.body);
    const r = await run(
      `INSERT INTO chat(sender,recipient,body,at) SELECT ?,?,?,? WHERE ((SELECT count(*) FROM actions WHERE kind='like' AND ((actor=? AND peer=?) OR (actor=? AND peer=?)))=2
       OR EXISTS(SELECT 1 FROM ties x JOIN ties y ON y.actor=x.peer AND y.peer=x.actor AND y.mode=x.mode WHERE x.actor=? AND x.peer=? AND x.kind='like' AND y.kind='like'))
       AND NOT EXISTS(SELECT 1 FROM actions WHERE kind='block' AND ((actor=? AND peer=?) OR (actor=? AND peer=?)))
       AND NOT EXISTS(SELECT 1 FROM chat WHERE sender=? AND recipient=? AND at>? AND body=?)`,
      u,
      id,
      body,
      now,
      u,
      id,
      id,
      u,
      u,
      id,
      u,
      id,
      id,
      u,
      u,
      id,
      now - 30000,
      body,
    );
    valid(r.meta.changes, "Mesaj yinelendi veya bağlantı kapandı.");
    events?.notify(u, id);
    return {};
  }
  if (op === "messages") {
    let rows = await all(
      "SELECT id,sender,body,at FROM chat WHERE ((sender=? AND recipient=?) OR (sender=? AND recipient=?)) AND id<? AND id>? ORDER BY id DESC LIMIT 60",
      u,
      id,
      id,
      u,
      int(1, Number.MAX_SAFE_INTEGER).parse(
        b.before ?? Number.MAX_SAFE_INTEGER,
      ),
      int(0, Number.MAX_SAFE_INTEGER).parse(b.since ?? 0),
    );
    if (rows.length && rows[0].id > Math.max(a?.seen ?? 0, tie?.seen ?? 0))
      await db.batch([
        sql(
          "UPDATE actions SET seen=max(seen,?) WHERE actor=? AND peer=?",
          rows[0].id,
          u,
          id,
        ),
        sql(
          "UPDATE ties SET seen=max(seen,?) WHERE actor=? AND peer=?",
          rows[0].id,
          u,
          id,
        ),
      ]);
    return {
      messages: rows
        .reverse()
        .map(({ sender, ...r }) => ({ ...r, mine: sender === u })),
    };
  }
  if (op === "reveal") {
    const wait = Math.max(0, pairedAt + revealDelay - now);
    const rows = await all(
      "SELECT person,data FROM photos WHERE person IN (?,?)",
      u,
      id,
    );
    const theirs = rows.find((r) => r.person === id);
    const mine = rows.some((r) => r.person === u);
    return {
      wait,
      mine,
      theirs: !!theirs,
      photo: !wait && mine && theirs ? theirs.data : null,
    };
  }
  if (op === "feedback") {
    check(loved && p.research && q.research);
    valid(
      [0, 7, 30, 90, 180].includes(b.stage) &&
        now >= Math.max(a.at, other.at) + day * b.stage,
    );
    const data = z
      .object({ met: z.boolean(), fit: int(1, 5), communication: int(1, 5) })
      .parse(b.data);
    await run(
      "INSERT OR REPLACE INTO outcomes SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM people WHERE id IN (?,?) AND json_extract(data,'$.research')=1)=2",
      u,
      id,
      String(b.stage),
      now,
      JSON.stringify({ ...data, version: config.version }),
      u,
      id,
    );
    return {};
  }
  check(false);
}
// Guests without credentials whose last session expired. This scans people, so it runs from the
// daily cron, never on a request. Sessions slide for 30 days, so a daily pass is early enough.
const abandoned =
  "DELETE FROM people WHERE id IN (SELECT p.id FROM people p WHERE p.created<? AND NOT EXISTS(SELECT 1 FROM credentials c WHERE c.owner=p.owner) AND NOT EXISTS(SELECT 1 FROM sessions s WHERE s.owner=p.owner AND s.expires>?) LIMIT 500)";
export async function sweep(db, now = Date.now()) {
  await db.prepare("DELETE FROM sessions WHERE expires<=?").bind(now).run();
  let removed = 0;
  for (let i = 0; i < 20; i++) {
    const r = await db
      .prepare(abandoned)
      .bind(now - 3600000, now)
      .run();
    removed += r.meta.changes;
    if (r.meta.changes < 500) break;
  }
  const sql = (s, ...v) => db.prepare(s).bind(...v);
  const tasks = [
    // Yedekler 30 gün tutulur; 35 gün sonra hangi hesabın silindiği bilgisi gerekmez.
    sql(
      "UPDATE erasures SET owner=NULL WHERE owner IS NOT NULL AND at<?",
      now - 35 * 86400000,
    ),
    sql("DELETE FROM erasures WHERE at<?", now - 3 * year),
    sql("DELETE FROM requests WHERE closed<?", now - year),
  ];
  if (removed)
    tasks.push(
      sql(
        "INSERT INTO erasures(at,reason,count) VALUES(?,'guest-expired',?)",
        now,
        removed,
      ),
    );
  for (const t of tasks) await t.run();
  return removed;
}
