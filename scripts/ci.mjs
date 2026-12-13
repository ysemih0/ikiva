// CI/CD yardımcıları. Sır içermez, günlüklere yalnız kimlik dışı bilgi yazar.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const placeholder = "00000000-0000-4000-8000-000000000000";

// wrangler.json yerel yer tutucu kimlik taşır. Gerçek D1 kimliği yalnız çalışma anında girilir.
export function liveConfig(config, databaseId) {
  const id = String(databaseId || "").trim();
  if (!uuid.test(id) || id === placeholder)
    throw Error("CLOUDFLARE_D1_DATABASE_ID geçerli bir D1 UUID değeri değil.");
  const next = structuredClone(config);
  if (next.d1_databases?.length !== 1 || next.d1_databases[0].binding !== "DB")
    throw Error("wrangler.json içinde tek bir DB bağlantısı bekleniyor.");
  next.d1_databases[0].database_id = id;
  return next;
}

export const migrationPrefix = (name) => /^(\d{4})_/.exec(name)?.[1] ?? null;

export function latestMigration(dir = "drizzle") {
  const names = readdirSync(dir)
    .filter((x) => x.endsWith(".sql"))
    .sort();
  if (!names.length) throw Error("Migration dosyası bulunamadı.");
  const last = migrationPrefix(names.at(-1));
  if (!last) throw Error("Migration adı 0000_ ile başlamalı: " + names.at(-1));
  return last;
}

// Dağıtım kapısı: depodaki en yeni migration, üretim D1'de uygulandığı beyan edilenden yeniyse dur.
export function schemaGate(latest, applied) {
  const value = String(applied || "").trim();
  if (!/^\d{4}$/.test(value))
    return {
      ok: false,
      message:
        "D1_LAST_APPLIED_MIGRATION değişkeni tanımlı değil veya dört haneli değil.",
    };
  if (latest > value)
    return {
      ok: false,
      message:
        "Depoda " +
        latest +
        " var, üretim D1 için beyan edilen son migration " +
        value +
        ". Önce 'Migrate D1' iş akışını onayla.",
    };
  return {
    ok: true,
    message: "Şema kapısı geçti (" + latest + " <= " + value + ").",
  };
}

function main(cmd) {
  if (cmd === "live-config") {
    const config = JSON.parse(readFileSync("wrangler.json", "utf8"));
    const live = liveConfig(config, process.env.CLOUDFLARE_D1_DATABASE_ID);
    writeFileSync("wrangler.live.json", JSON.stringify(live, null, 2));
    console.log("wrangler.live.json üretildi (D1 kimliği günlüğe yazılmadı).");
  } else if (cmd === "schema-gate") {
    const result = schemaGate(
      latestMigration(),
      process.env.D1_LAST_APPLIED_MIGRATION,
    );
    console.log(result.message);
    if (!result.ok) process.exit(1);
  } else {
    console.error("Kullanım: node scripts/ci.mjs live-config | schema-gate");
    process.exit(2);
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  main(process.argv[2]);
