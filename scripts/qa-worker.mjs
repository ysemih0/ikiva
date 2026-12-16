// Isolated remote smoke test. No D1, account secrets, user inputs or public registration.
import { DurableObject } from "cloudflare:workers";
import app, { Room } from "../worker/index.mjs";
import { notice } from "../core/access.mjs";
export { Room };
export default {
  async fetch(req, env) {
    if (req.method !== "POST" || Date.now() > Number(env.END))
      return new Response(null, { status: 404 });
    const hash = Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(req.headers.get("X-Check") || ""),
        ),
      ),
      (x) => x.toString(16).padStart(2, "0"),
    ).join("");
    if (hash !== env.CHECK_HASH) return new Response(null, { status: 403 });
    return env.CASE.get(env.CASE.newUniqueId()).fetch(req);
  },
};
export class Smoke extends DurableObject {
  async fetch() {
    const storage = this.ctx.storage,
      sql = storage.sql;
    const env = {
      ...this.env,
      AUTH_PEPPER: crypto.randomUUID(),
      QA_ONLY: "isolated",
      DB: {
        prepare: (q) => ({
          bind: (...v) => ({
            first: () => sql.exec(q, ...v).toArray()[0],
            all: () => ({ results: sql.exec(q, ...v).toArray() }),
            run: () => {
              const c = sql.exec(q, ...v);
              c.toArray();
              return {
                meta: { changes: sql.exec("SELECT changes() AS n").one().n },
              };
            },
          }),
        }),
        batch: (tasks) =>
          storage.transactionSync(() => tasks.map((t) => t.run())),
      },
    };
    let step = "schema";
    try {
      sql.exec(this.env.SCHEMA);
      const client = () => {
        let cookie = "";
        return async (op, body = {}, expected = 200) => {
          step = op;
          const origin = "https://qa.invalid";
          const r = await app.fetch(
            new Request(origin + "/api", {
              method: "POST",
              headers: {
                origin,
                "CF-Connecting-IP": "192.0.2.1",
                cookie,
                "x-ikiva": "1",
                "content-type": "application/json",
              },
              body: JSON.stringify({ op, ...body }),
            }),
            env,
            this.ctx,
          );
          if (r.status !== expected) {
            step += " " + (await r.json()).error;
            throw Error(op + " HTTP " + r.status);
          }
          if (r.headers.has("set-cookie"))
            cookie = r.headers.get("set-cookie").split(";")[0];
          return r.json();
        };
      };
      const a = client(),
        b = client();
      const { challenge } = await a("policy");
      await new Promise((r) => setTimeout(r, 1800));
      for (const c of [a, b]) {
        const username =
            "qa" + crypto.randomUUID().replaceAll("-", "").slice(0, 12),
          proof = crypto.randomUUID().replaceAll("-", "").repeat(2);
        const { p } = await c("signup", {
          username,
          proof,
          challenge,
          notice,
          adult: true,
          terms: true,
          informed: true,
          name: "Test",
          birth: "1999-01-01",
        });
        await c("logout");
        await c("login", { username, proof });
        p.visible = true;
        p.city = "Test";
        p.answers = { "2-0": { x: 1 } };
        await c("save", { p, rev: 1, share: true });
      }
      const id = (await a("discover")).cards[0].id,
        other = (await b("discover")).cards[0].id;
      await a("like", { id });
      await a("send", { id, body: "Test" }, 403);
      await b("like", { id: other });
      await a("send", { id, body: "deneme" });
      if ((await b("messages", { id: other })).messages[0].body !== "deneme")
        throw Error();
      await b("block", { id: other });
      await a("messages", { id }, 403);
      for (const c of [a, b]) await c("delete", { confirm: "SİL" });
      if (sql.exec("SELECT COUNT(*) AS n FROM people").one().n !== 0)
        throw Error();
      return Response.json({
        passed: [
          "signup",
          "login",
          "discover",
          "mutual-like",
          "send",
          "read",
          "block",
          "delete",
        ],
      });
    } catch (e) {
      return Response.json(
        {
          step,
          status: String(e).match(/HTTP [0-9]+/)?.[0] || "failed",
          error: e.name,
        },
        { status: 500 },
      );
    } finally {
      await storage.deleteAll();
    }
  }
}
