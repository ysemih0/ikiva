// Applies drizzle/*.sql that are not yet recorded, using D1's own bookkeeping table
// (d1_migrations), so a database imported from a D1 export continues where D1 stopped.
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
const file =
  process.argv[2] || process.env.DB_FILE || "/var/lib/ikiva/ikiva.db";
const dir = new URL("../drizzle/", import.meta.url);
const db = new DatabaseSync(file);
db.exec(
  "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS d1_migrations(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)",
);
const done = new Set(
  db
    .prepare("SELECT name FROM d1_migrations")
    .all()
    .map((r) => r.name),
);
const list = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort();
const pending = list.filter((f) => !done.has(f));
if (process.argv.includes("--list")) {
  console.log(
    JSON.stringify({ applied: list.length - pending.length, pending }),
  );
  process.exit(0);
}
for (const f of pending) {
  db.exec("BEGIN");
  try {
    db.exec(
      readFileSync(new URL(f, dir), "utf8").replaceAll(
        "--> statement-breakpoint",
        "",
      ),
    );
    db.prepare("INSERT INTO d1_migrations(name) VALUES(?)").run(f);
    db.exec("COMMIT");
    console.log("applied", f);
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
console.log(JSON.stringify({ applied: list.length, pending: 0 }));
db.close();
