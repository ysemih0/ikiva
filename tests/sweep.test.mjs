import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { sweep } from "../core/service.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("günlük temizlik yalnız süresi dolmuş misafirleri siler", async () => {
  const s = new DatabaseSync(":memory:");
  for (const file of readdirSync("drizzle")
    .filter((x) => x.endsWith(".sql"))
    .sort())
    s.exec(
      readFileSync("drizzle/" + file, "utf8").replaceAll(
        "--> statement-breakpoint",
        "",
      ),
    );
  const db = {
    prepare: (q) => ({
      bind: (...v) => ({ run: () => ({ meta: s.prepare(q).run(...v) }) }),
    }),
  };
  const now = Date.now(),
    old = now - 7200000;
  const person = (id, created) =>
    s
      .prepare("INSERT INTO people VALUES(?,?,?,0,0,1,'{}')")
      .run(id, "o-" + id, created);
  person("gone", old); // guest, session expired
  person("live", old); // guest with a live session
  person("member", old); // has credentials
  person("fresh", now); // guest created within the hour
  s.prepare("INSERT INTO sessions VALUES('a','o-gone',?)").run(now - 1);
  s.prepare("INSERT INTO sessions VALUES('b','o-live',?)").run(now + 86400000);
  s.prepare("INSERT INTO credentials VALUES('o-member','member','v',1)").run();
  assert.equal(await sweep(db, now), 1);
  assert.deepEqual(
    s
      .prepare("SELECT id FROM people ORDER BY id")
      .all()
      .map((r) => r.id),
    ["fresh", "live", "member"],
  );
  assert.equal(s.prepare("SELECT count(*) n FROM sessions").get().n, 1);
});
