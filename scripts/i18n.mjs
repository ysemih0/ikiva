// Çeviri anahtarlarını kaynak koddan çıkarır ve her etkin dilde eksikleri bulur.
//   node scripts/i18n.mjs            → eksik ve kullanılmayan anahtar sayısı (eksik varsa çıkış 1)
//   node scripts/i18n.mjs --missing  → eksik anahtarların listesi
//   node scripts/i18n.mjs --unused   → hiçbir yerde kullanılmayan çeviriler
// Anahtar = t("…") ve N_("…") çağrılarının sabit ilk argümanı, ayrıca sunucunun kullanıcıya
// döndürdüğü hata metinleri (check/valid/respond/zod mesajları). Ayrıntı I18N.md.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAst } from "rolldown/parseAst";

const root = fileURLToPath(new URL("..", import.meta.url));
const walk = (dir) =>
  readdirSync(join(root, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(root, p)).isDirectory()
      ? walk(p)
      : /\.(jsx|mjs)$/.test(f)
        ? [p]
        : [];
  });

// Kullanıcıya görünen sunucu metinleri: bu çağrıların ikinci (check/valid) argümanı.
const serverFiles = [
  "core/service.mjs",
  "worker/index.mjs",
  "server/node.mjs",
  "server/email-auth.mjs",
];

export function extract() {
  const keys = new Map();
  const add = (k, where) => {
    if (!keys.has(k)) keys.set(k, new Set());
    keys.get(k).add(where);
  };
  const files = [
    ...walk("app"),
    ...walk("core").filter((f) => !f.includes("i18n")),
    ...serverFiles,
  ];
  for (const file of files) {
    const src = readFileSync(join(root, file), "utf8");
    const rel = relative(root, join(root, file)).replace(/\\/g, "/");
    const ast = parseAst(src, { lang: file.endsWith(".jsx") ? "jsx" : "js" });
    (function visit(node, parent) {
      if (!node || typeof node.type !== "string") return;
      if (node.type === "CallExpression") {
        const name =
          node.callee.type === "Identifier"
            ? node.callee.name
            : node.callee.type === "MemberExpression" && !node.callee.computed
              ? node.callee.property.name
              : "";
        const [a0, a1] = node.arguments;
        const lit = (a) =>
          a && a.type === "Literal" && typeof a.value === "string"
            ? a.value
            : null;
        if (["t", "N_", "tx"].includes(name) && lit(a0)) add(lit(a0), rel);
        if (serverFiles.includes(rel)) {
          if (["check", "valid"].includes(name) && lit(a1)) add(lit(a1), rel);
          if (["min", "max"].includes(name) && lit(a1)) add(lit(a1), rel);
        }
      }
      if (
        serverFiles.includes(rel) &&
        node.type === "Property" &&
        node.key?.name === "error" &&
        node.value?.type === "Literal" &&
        typeof node.value.value === "string"
      )
        add(node.value.value, rel);
      for (const [k, v] of Object.entries(node)) {
        if (k === "type" || k === "start" || k === "end") continue;
        if (Array.isArray(v)) v.forEach((x) => x && visit(x, node));
        else if (v && typeof v === "object") visit(v, node);
      }
    })(ast, null);
    // Sunucunun JSON dizesi olarak yazdığı hatalar (server/node.mjs).
    if (serverFiles.includes(rel))
      for (const m of src.matchAll(/'\{"error":"([^"]+)"\}'/g)) add(m[1], rel);
    // Sabit varsayılan mesajlar: check(ok, msg = "…")
    if (serverFiles.includes(rel))
      for (const m of src.matchAll(/msg = "([^"]+)"/g)) add(m[1], rel);
  }
  return keys;
}

export async function report() {
  const { supported, source } = await import("../core/i18n/index.mjs");
  const keys = extract();
  const out = {};
  for (const lang of supported.filter((l) => l !== source)) {
    const { messages } = await import(`../core/i18n/${lang}/index.mjs`);
    out[lang] = {
      missing: [...keys.keys()].filter((k) => !Object.hasOwn(messages, k)),
      unused: Object.keys(messages).filter((k) => !keys.has(k)),
    };
  }
  return { keys, out };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { keys, out } = await report();
  let bad = false;
  for (const [lang, r] of Object.entries(out)) {
    console.log(
      `${lang}: ${keys.size} anahtar, ${r.missing.length} eksik, ${r.unused.length} kullanılmayan`,
    );
    if (process.argv.includes("--missing"))
      for (const k of r.missing)
        console.log(
          "  - " + JSON.stringify(k) + "  " + [...keys.get(k)].join(","),
        );
    if (process.argv.includes("--unused"))
      for (const k of r.unused) console.log("  ~ " + JSON.stringify(k));
    if (r.missing.length) bad = true;
  }
  process.exit(bad ? 1 : 0);
}
