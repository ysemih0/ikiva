// The subset of the Cloudflare D1 API that core/ and worker/ use, on node:sqlite.
// Statements run synchronously in one process; batch() is one IMMEDIATE transaction, like D1.
import { DatabaseSync } from "node:sqlite";
const value = (v) => {
  if (v === undefined) throw new TypeError("D1_TYPE_ERROR: undefined");
  return typeof v === "boolean" ? Number(v) : v;
};
export function open(file) {
  const db = new DatabaseSync(file);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;",
  );
  const cache = new Map();
  const prepared = (q) => {
    let s = cache.get(q);
    if (!s) cache.set(q, (s = db.prepare(q)));
    return s;
  };
  const execute = (q, args) => {
    const s = prepared(q);
    if (s.columns().length)
      return { results: s.all(...args), meta: { changes: 0 }, success: true };
    const r = s.run(...args);
    return {
      results: [],
      meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) },
      success: true,
    };
  };
  const statement = (q, args = []) => ({
    bind: (...a) => statement(q, a.map(value)),
    first: async (col) => {
      const row = prepared(q).get(...args) ?? null;
      return col ? (row?.[col] ?? null) : row;
    },
    all: async () => execute(q, args),
    run: async () => execute(q, args),
    raw: async () =>
      prepared(q)
        .all(...args)
        .map((r) => Object.values(r)),
    _execute: () => execute(q, args),
  });
  return {
    sqlite: db,
    prepare: (q) => statement(q),
    async batch(list) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const out = list.map((s) => s._execute());
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    async exec(q) {
      db.exec(q);
      return { count: 0 };
    },
  };
}
