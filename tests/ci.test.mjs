import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  liveConfig,
  schemaGate,
  latestMigration,
  migrationPrefix,
} from "../scripts/ci.mjs";
const config = JSON.parse(readFileSync("wrangler.json", "utf8"));
const id = "0123abcd-4567-4890-8abc-def012345678";
test("Canlı yapılandırma yalnız D1 kimliğini değiştirir ve kaynağı bozmaz", () => {
  const live = liveConfig(config, id);
  assert.equal(live.d1_databases[0].database_id, id);
  assert.equal(config.d1_databases[0].database_id.startsWith("0000"), true);
  assert.deepEqual(
    { ...live, d1_databases: 0 },
    { ...config, d1_databases: 0 },
  );
  for (const bad of ["", undefined, "abc", config.d1_databases[0].database_id])
    assert.throws(() => liveConfig(config, bad));
});
test("Şema kapısı uygulanmamış migration varken dağıtımı durdurur", () => {
  assert.equal(schemaGate("0004", "0004").ok, true);
  assert.equal(schemaGate("0004", "0005").ok, true);
  assert.equal(schemaGate("0004", "0003").ok, false);
  assert.equal(schemaGate("0004", "").ok, false);
  assert.equal(schemaGate("0004", "0004_x").ok, false);
  assert.match(latestMigration(), /^\d{4}$/);
  assert.equal(migrationPrefix("0003_sticky_the_call.sql"), "0003");
});
test("Workflow dosyaları sır sızdırmaz ve dağıtımı üretim dalına bağlar", () => {
  const dir = ".github/workflows/";
  for (const file of readdirSync(dir)) {
    const text = readFileSync(dir + file, "utf8");
    assert.doesNotMatch(text, /pull_request_target/, file);
    assert.doesNotMatch(text, /echo[^\n]*secrets\./, file);
    assert.match(text, /permissions:\s*\n\s+contents: read/, file);
  }
  for (const file of ["deploy.yml", "migrate-d1.yml"]) {
    const text = readFileSync(dir + file, "utf8");
    assert.match(text, /refs\/heads\/cloudflare/, file);
    assert.match(text, /concurrency:/, file);
    assert.match(text, /environment:/, file);
  }
  assert.doesNotMatch(
    readFileSync(dir + "deploy.yml", "utf8"),
    /migrations apply/,
  );
});
