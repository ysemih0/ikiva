import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const cli = (args, output = false) =>
  execFileSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", ...args],
    {
      encoding: "utf8",
      stdio: output ? ["ignore", "pipe", "inherit"] : "inherit",
      env: {
        ...process.env,
        WRANGLER_SEND_METRICS: "false",
        WRANGLER_HIDE_BANNER: "true",
      },
    },
  );
const config = JSON.parse(readFileSync("wrangler.json", "utf8"));
const target = config.d1_databases[0];
const list = JSON.parse(cli(["d1", "list", "--json"], true));
const db = list.find((x) => x.name === target.database_name);
if (!db?.uuid)
  throw Error("Hedef veritabanı bulunamadı. Cloudflare hesabını kontrol et.");
target.database_id = db.uuid;
const file = "wrangler.live.json";
writeFileSync(file, JSON.stringify(config, null, 2));
console.log("Yerel bağlantı ayarları hazır. Hedef:", config.name);
if (process.argv.includes("--deploy")) {
  cli(["d1", "migrations", "apply", "DB", "--remote", "--config", file]);
  cli(["deploy", "--config", file]);
}
