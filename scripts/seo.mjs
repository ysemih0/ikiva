// Herkese açık sayfalar için dil başına statik HTML. Derlemede dist/index.html şablon alınır ve her
// sayfa/dil için başlık, açıklama, html lang, canonical, hreflang ve Open Graph etiketleri yazılır:
//   /            → index.html          /en            → en.html
//   /bilim       → bilim.html          /en/science    → en/science.html  (gizlilik, kosullar aynı)
// Caddy `try_files {path} {path}.html /index.html` ile sunar. Kişisel sayfalar (/kayit, /yonetim,
// davet bağlantıları) şablonun kendisini alır; arama motoru engeli (noindex) her sayfada kalır.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { locales, supported, source, pages } from "../core/i18n/index.mjs";
import trSeo from "../core/i18n/tr/seo.mjs";
import enSeo from "../core/i18n/en/seo.mjs";

export const origin = "https://ikiva.com.tr";
const seo = { tr: trSeo, en: enSeo };
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
// "/" → index.html, "/en" → en.html, "/en/science" → en/science.html
export const fileOf = (path) =>
  path === "/" ? "index.html" : path.slice(1) + ".html";

export function head(lang, page) {
  const s = seo[lang][page];
  const url = origin + locales[lang].paths[page];
  const alternates = supported.map(
    (l) =>
      `<link rel="alternate" hreflang="${l}" href="${origin + locales[l].paths[page]}" />`,
  );
  // x-default: önek olmayan adres tarayıcı diline göre dil seçer.
  alternates.push(
    `<link rel="alternate" hreflang="x-default" href="${origin + locales[source].paths[page]}" />`,
  );
  return [
    `<title>${esc(s.title)}</title>`,
    `<meta name="description" content="${esc(s.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...alternates,
    `<meta property="og:title" content="${esc(s.title)}" />`,
    `<meta property="og:description" content="${esc(s.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:site_name" content="ikiva" />`,
    `<meta property="og:locale" content="${locales[lang].og}" />`,
    ...supported
      .filter((l) => l !== lang)
      .map(
        (l) =>
          `<meta property="og:locale:alternate" content="${locales[l].og}" />`,
      ),
    `<meta property="og:image" content="${origin + s.image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(s.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
}

// Şablondaki üst bilgi bloğu (title'dan twitter:card'a kadar) sayfa ve dile göre değişir.
const block = /<title>[\s\S]*?<meta name="twitter:card"[^>]*>/;
export function render(template, lang, page) {
  if (!block.test(template))
    throw Error("index.html üst bilgi bloğu bulunamadı");
  return template
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(block, head(lang, page));
}

export function sitemap() {
  const rows = pages.flatMap((page) =>
    supported.map((lang) => {
      const links = supported
        .map(
          (l) =>
            `    <xhtml:link rel="alternate" hreflang="${l}" href="${origin + locales[l].paths[page]}"/>`,
        )
        .join("\n");
      return `  <url>\n    <loc>${origin + locales[lang].paths[page]}</loc>\n${links}\n  </url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows.join("\n")}\n</urlset>\n`;
}

// Vite eklentisi: derleme bitince dist içine sayfa HTML'leri ve sitemap.xml yazar.
export function seoPages() {
  let out = "dist";
  return {
    name: "ikiva-seo-pages",
    apply: "build",
    configResolved(c) {
      out = c.build.outDir;
    },
    closeBundle() {
      const template = readFileSync(join(out, "index.html"), "utf8");
      for (const lang of supported)
        for (const page of pages) {
          const file = join(out, fileOf(locales[lang].paths[page]));
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, render(template, lang, page));
        }
      writeFileSync(join(out, "sitemap.xml"), sitemap());
    },
  };
}
